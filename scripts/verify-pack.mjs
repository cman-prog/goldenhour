import { Buffer } from 'node:buffer';
import console from 'node:console';
import process from 'node:process';
import { TextDecoder } from 'node:util';
import { createHash } from 'node:crypto';
import { open } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { crc32, inflateRawSync } from 'node:zlib';
import limits from '../src/evidence-pack/limits.json' with { type: 'json' };

const mebibyte = 1024 * 1024;

const originalPath =
  /^originals\/[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const derived = new Map([
  ['extracted-fields.json', ['extracted-fields', 'application/json']],
  ['timeline.md', ['timeline', 'text/markdown']],
]);
const manifestPath = 'manifest.json';
const shaPattern = /^[a-f0-9]{64}$/;
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const utc = (value) =>
  typeof value === 'string' &&
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value) &&
  Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString() === value;

function check(ok, path, reason) {
  if (!ok) throw new Error(path + ': ' + reason);
}

// Index bounded, single-disk ZIP entries without writing any file to disk.
function zipIndex(bytes) {
  check(
    bytes.length >= 22 && bytes.length <= limits.archiveMiB * mebibyte,
    'ZIP',
    'archive size outside limits',
  );
  const end = bytes.length - 22;
  const u16 = (at) => bytes.readUInt16LE(at);
  const u32 = (at) => bytes.readUInt32LE(at);
  check(
    u32(end) === 0x06054b50 && u16(end + 20) === 0,
    'ZIP',
    'invalid end record',
  );
  check(
    u16(end + 4) === 0 && u16(end + 6) === 0,
    'ZIP',
    'multiple disks are unsupported',
  );
  const count = u16(end + 10);
  check(
    count === u16(end + 8) && count >= 4 && count <= limits.originalCount + 3,
    'ZIP',
    'invalid entry count',
  );
  const central = u32(end + 16);
  check(
    central + u32(end + 12) === end,
    'ZIP',
    'invalid central directory extent',
  );

  const entries = new Map();
  let total = 0;
  let at = central;
  for (let i = 0; i < count; i++) {
    check(
      at + 46 <= end && u32(at) === 0x02014b50,
      'ZIP',
      'bad central directory entry',
    );
    const nameLength = u16(at + 28);
    const extraLength = u16(at + 30);
    const commentLength = u16(at + 32);
    const next = at + 46 + nameLength + extraLength + commentLength;
    check(next <= end, 'ZIP', 'truncated central directory entry');
    const nameBytes = bytes.subarray(at + 46, at + 46 + nameLength);
    const path = nameBytes.toString('latin1');
    check(
      path === manifestPath || derived.has(path) || originalPath.test(path),
      JSON.stringify(path),
      'unexpected or unsafe path',
    );
    check(!entries.has(path), path, 'duplicate ZIP entry');
    check(
      extraLength === 0 && (path === manifestPath || commentLength === 0),
      path,
      'unsupported ZIP metadata',
    );
    const attributes = u32(at + 38);
    const unixType = (attributes >>> 16) & 0xf000;
    check(
      (unixType === 0 || unixType === 0x8000) && !(attributes & 0x18),
      path,
      'only regular files are supported',
    );
    const flags = u16(at + 8);
    const method = u16(at + 10);
    check(
      (flags & ~0x800) === 0 &&
        (method === 0 || method === 8) &&
        u16(at + 34) === 0,
      path,
      'unsupported ZIP encoding',
    );
    const crc = u32(at + 16);
    const packed = u32(at + 20);
    const size = u32(at + 24);
    const offset = u32(at + 42);
    total += size;
    check(
      size <= limits.entryMiB * mebibyte &&
        total <= limits.payloadMiB * mebibyte,
      path,
      'uncompressed size exceeds limits',
    );
    check(method !== 0 || packed === size, path, 'stored size mismatch');
    check(
      offset + 30 <= central && u32(offset) === 0x04034b50,
      path,
      'invalid local header',
    );
    const start = offset + 30 + u16(offset + 26) + u16(offset + 28);
    const finish = start + packed;
    check(
      finish <= central &&
        u16(offset + 26) === nameLength &&
        u16(offset + 28) === 0 &&
        bytes
          .subarray(offset + 30, offset + 30 + nameLength)
          .equals(nameBytes) &&
        u16(offset + 6) === flags &&
        u16(offset + 8) === method &&
        u32(offset + 14) === crc &&
        u32(offset + 18) === packed &&
        u32(offset + 22) === size,
      path,
      'local and central headers disagree',
    );
    const comment = bytes
      .subarray(next - commentLength, next)
      .toString('latin1');
    entries.set(path, { offset, start, finish, size, method, crc, comment });
    at = next;
  }
  check(at === end, 'ZIP', 'extra central directory bytes');
  let cursor = 0;
  for (const [path, entry] of [...entries].sort(
    (a, b) => a[1].offset - b[1].offset,
  )) {
    check(
      entry.offset === cursor,
      path,
      'overlapping or unindexed local entries',
    );
    cursor = entry.finish;
  }
  check(
    cursor === central,
    'ZIP',
    'unindexed bytes before the central directory',
  );
  return entries;
}

function readEntry(bytes, path, entry) {
  const compressed = bytes.subarray(entry.start, entry.finish);
  let payload;
  try {
    if (entry.method === 0) payload = compressed;
    else {
      const result = inflateRawSync(compressed, {
        info: true,
        maxOutputLength: Math.max(1, entry.size),
      });
      check(
        result.engine.bytesWritten === compressed.length,
        path,
        'trailing compressed bytes',
      );
      payload = result.buffer;
    }
  } catch {
    throw new Error(path + ': invalid compressed payload');
  }
  check(
    payload.length === entry.size && crc32(payload) === entry.crc,
    path,
    'ZIP length or checksum mismatch',
  );
  return payload;
}

function readManifest(bytes, entries) {
  const entry = entries.get(manifestPath);
  check(entry, manifestPath, 'missing file');
  const payload = readEntry(bytes, manifestPath, entry);
  check(
    entry.comment === 'sha256:' + sha(payload),
    manifestPath,
    'SHA-256 mismatch',
  );
  let manifest;
  try {
    manifest = JSON.parse(
      new TextDecoder('utf-8', { fatal: true }).decode(payload),
    );
  } catch {
    throw new Error(manifestPath + ': invalid UTF-8 JSON');
  }
  check(
    manifest?.formatVersion === 1 &&
      utc(manifest.exportedAt) &&
      Number.isSafeInteger(manifest.revision) &&
      manifest.revision >= 0 &&
      Array.isArray(manifest.entries) &&
      manifest.entries.length <= limits.originalCount + 2,
    manifestPath,
    'invalid v1 metadata',
  );
  return manifest;
}

export function verifyPack(bytes) {
  const entries = zipIndex(bytes);
  const manifest = readManifest(bytes, entries);
  const seen = new Set([manifestPath]);
  let previous = '';
  for (const item of manifest.entries) {
    const path = item?.path;
    check(
      typeof path === 'string' &&
        !seen.has(path) &&
        path > previous &&
        (derived.has(path) || originalPath.test(path)),
      manifestPath,
      'invalid, duplicate or unsorted entry path',
    );
    previous = path;
    seen.add(path);
    const file = entries.get(path);
    check(file, path, 'missing file');
    const [role, type] = derived.get(path) ?? ['original', null];
    check(
      item.role === role &&
        (type
          ? item.type === type
          : typeof item.type === 'string' &&
            /^[\w.+-]+\/[\w.+-]+(?:;[\w.-]+=[\w.-]+)*$/.test(item.type)),
      path,
      'invalid role or media type',
    );
    check(
      typeof item.sha256 === 'string' && shaPattern.test(item.sha256),
      path,
      'invalid SHA-256',
    );
    if (role === 'original') {
      check(
        utc(item.importedAt) &&
          item.captureProvenance === 'unknown' &&
          item.capturedAt === null,
        path,
        'invalid original timestamps',
      );
    } else {
      check(
        item.captureProvenance === 'generated' &&
          item.capturedAt === manifest.exportedAt &&
          item.importedAt === undefined,
        path,
        'invalid generated timestamps',
      );
    }
    check(item.byteLength === file.size, path, 'manifest length mismatch');
    check(
      sha(readEntry(bytes, path, file)) === item.sha256,
      path,
      'SHA-256 mismatch',
    );
  }
  for (const path of derived.keys())
    check(seen.has(path), path, 'missing required payload');
  check(seen.size > derived.size + 1, manifestPath, 'no originals');
  for (const path of entries.keys())
    check(seen.has(path), path, 'unlisted file');
  return manifest.entries.length;
}

async function main() {
  if (process.argv.length !== 3)
    throw new Error('Usage: npm run verify-pack -- <zip>');
  const file = await open(process.argv[2], 'r');
  try {
    const stat = await file.stat();
    const { size } = stat;
    check(
      stat.isFile() && size >= 22 && size <= limits.archiveMiB * mebibyte,
      'ZIP',
      'archive size outside limits',
    );
    const bytes = Buffer.allocUnsafe(size);
    let offset = 0;
    while (offset < size) {
      const { bytesRead } = await file.read(
        bytes,
        offset,
        size - offset,
        offset,
      );
      check(bytesRead > 0, 'ZIP', 'file was truncated');
      offset += bytesRead;
    }
    const extra = Buffer.alloc(1);
    check(
      (await file.read(extra, 0, 1, size)).bytesRead === 0,
      'ZIP',
      'file grew during verification',
    );
    console.log('Verified ' + verifyPack(bytes) + ' payloads and manifest.');
  } finally {
    await file.close();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    await main();
  } catch (error) {
    console.error('Verification failed: ' + error.message);
    process.exitCode = 1;
  }
}
