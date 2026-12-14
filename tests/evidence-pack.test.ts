import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { strFromU8, unzipSync, zipSync, type Zippable } from 'fflate';
import { buildPack } from '../src/evidence-pack/build';
import { extractText } from '../src/extract';

const synthetic = {
  synthetic: true,
  receipt: 'UTR: 619348172504\r\nAmount paid: INR 720.50',
};
const importedAt = '2026-12-14T00:00:00.000Z';
const exportedAt = '2026-12-14T00:20:00.000Z';
const hash = (bytes: Uint8Array) =>
  createHash('sha256').update(bytes).digest('hex');
const fromJSON = (bytes: Uint8Array) => JSON.parse(strFromU8(bytes));
let dir: string;
let valid: Uint8Array;
let payloads: Record<string, Uint8Array>;

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'goldenhour-pack-test-'));
  const evidence = [
    {
      id: 'internal-text',
      caseId: 'private-case',
      kind: 'text' as const,
      importedAt,
      blob: new Blob([synthetic.receipt], { type: 'text/plain;charset=utf-8' }),
    },
    {
      id: 'internal-image',
      caseId: 'private-case',
      kind: 'image' as const,
      importedAt,
      blob: new Blob(
        [
          new Uint8Array(
            readFileSync(
              new URL('./fixtures/synthetic-receipt.png', import.meta.url),
            ),
          ),
        ],
        { type: 'image/png' },
      ),
    },
  ];
  valid = await buildPack(
    {
      revision: 3,
      originals: evidence,
      readings: [
        {
          caseId: 'private-case',
          originalId: 'internal-text',
          extraction: extractText(synthetic.receipt),
        },
      ],
      decisions: [
        {
          id: 'private-decision',
          caseId: 'private-case',
          originalId: 'internal-text',
          field: 'review.reference',
          value: '619348172505',
          decidedAt: importedAt,
          revision: 3,
        },
      ],
    },
    exportedAt,
  );
  payloads = unzipSync(valid);
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

function verify(bytes: Uint8Array) {
  const path = join(dir, 'evidence.zip');
  writeFileSync(path, bytes);
  const result = spawnSync(
    process.execPath,
    ['scripts/verify-pack.mjs', path],
    { encoding: 'utf8' },
  );
  if (result.error) throw result.error;
  return result;
}

function repack(files: Record<string, Uint8Array>) {
  const archive: Zippable = {};
  for (const [path, bytes] of Object.entries(files))
    archive[path] =
      path === 'manifest.json'
        ? [bytes, { comment: 'sha256:' + hash(payloads[path]) }]
        : bytes;
  return zipSync(archive);
}

test('verifies original bytes, provenance, and reviewed and candidate fields', () => {
  const result = verify(valid);
  expect(result.status, result.stderr).toBe(0);
  expect(result.stdout).toContain('Verified 4 payloads and manifest.');
  const manifest = fromJSON(payloads['manifest.json']);
  expect(manifest).toMatchObject({ revision: 3, exportedAt, formatVersion: 1 });
  const originals = manifest.entries.filter(
    (item: { role: string }) => item.role === 'original',
  );
  expect(originals).toHaveLength(2);
  for (const item of originals) {
    expect(item).toMatchObject({
      importedAt,
      capturedAt: null,
      captureProvenance: 'unknown',
    });
    expect(item.sha256).toBe(hash(payloads[item.path]));
  }
  expect(
    strFromU8(
      payloads[
        originals.find((item: { type: string }) =>
          item.type.startsWith('text/'),
        ).path
      ],
    ),
  ).toBe(synthetic.receipt);
  const fields = fromJSON(payloads['extracted-fields.json']);
  const populated = fields.originals.find(
    (row: { fields: unknown[] }) => row.fields.length,
  ).fields;
  expect(populated).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        kind: 'review.reference',
        status: 'confirmed',
        value: '619348172505',
        sourceSpan: null,
        candidates: [expect.objectContaining({ value: '619348172504' })],
      }),
      expect.objectContaining({
        kind: 'review.amount',
        status: 'needs-confirmation',
        value: '720.50',
        sourceSpan: expect.objectContaining({ kind: 'text' }),
      }),
      expect.objectContaining({
        kind: 'review.dateTime',
        status: 'unknown',
        value: null,
        sourceSpan: null,
      }),
    ]),
  );
  const timeline = strFromU8(payloads['timeline.md']);
  expect(timeline).toContain('Draft — review before sending');
  expect(timeline).toContain('Field reviewed (user action)');
  expect(timeline).not.toContain('internal-text');
});

test('rejects a one-byte change to each file and accepts the restored pack', () => {
  for (const [path, bytes] of Object.entries(payloads)) {
    const changed = bytes.slice();
    changed[0] ^= 1;
    const result = verify(repack({ ...payloads, [path]: changed }));
    expect(result.status, path).toBe(1);
    expect(result.stderr).toContain(path + ': SHA-256 mismatch');
  }
  expect(verify(valid).status).toBe(0);
});

test('rejects missing, extra and unsafe entries', () => {
  for (const path of Object.keys(payloads)) {
    const omitted = { ...payloads };
    delete omitted[path];
    const result = verify(repack(omitted));
    expect(result.status, path).toBe(1);
    expect(result.stderr).toContain(path + ': missing file');
  }
  const unlisted = 'originals/00000000-0000-4000-8000-000000000001';
  const extra = verify(repack({ ...payloads, [unlisted]: new Uint8Array() }));
  expect(extra.status).toBe(1);
  expect(extra.stderr).toContain(unlisted + ': unlisted file');
  const unsafe = verify(repack({ ...payloads, '../extra': new Uint8Array() }));
  expect(unsafe.status).toBe(1);
  expect(unsafe.stderr).toContain('unexpected or unsafe path');
});

test('rejects duplicated entries and non-regular files', () => {
  const [first, second] = Object.keys(payloads).filter((path) =>
    path.startsWith('originals/'),
  );
  const duplicate = Buffer.from(valid);
  let offset = duplicate.indexOf(second);
  let copies = 0;
  while (offset >= 0) {
    const local =
      offset >= 30 && duplicate.readUInt32LE(offset - 30) === 0x04034b50;
    const central =
      offset >= 46 && duplicate.readUInt32LE(offset - 46) === 0x02014b50;
    if (local || central) {
      duplicate.write(first, offset, 'ascii');
      copies++;
    }
    offset = duplicate.indexOf(second, offset + second.length);
  }
  expect(copies).toBe(2);
  const duplicated = verify(duplicate);
  expect(duplicated.status).toBe(1);
  expect(duplicated.stderr).toContain(first + ': duplicate ZIP entry');

  const link = zipSync({
    ...payloads,
    [first]: [payloads[first], { os: 3, attrs: 0xa000 << 16 }],
    'manifest.json': [
      payloads['manifest.json'],
      { comment: 'sha256:' + hash(payloads['manifest.json']) },
    ],
  });
  const linked = verify(link);
  expect(linked.status).toBe(1);
  expect(linked.stderr).toContain(first + ': only regular files are supported');
});
