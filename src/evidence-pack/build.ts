import { zipSync, type Zippable } from 'fflate';
import type { Snapshot } from '../case-store';
import { latestDecision, reviewFields, reviewStatus } from '../review-fields';
import limits from './limits.json';

const mebibyte = 1024 * 1024;

const draft = 'Draft — review before sending';
const encoder = new TextEncoder();

export type PackInput = Pick<
  Snapshot,
  'originals' | 'readings' | 'decisions'
> & {
  revision: number;
};

type Payload = {
  path: string;
  role: 'original' | 'extracted-fields' | 'timeline';
  type: string;
  bytes: Uint8Array<ArrayBuffer>;
  capturedAt: string | null;
  captureProvenance: 'unknown' | 'generated';
  importedAt?: string;
};

async function digest(bytes: Uint8Array<ArrayBuffer>) {
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash), (part) =>
    part.toString(16).padStart(2, '0'),
  ).join('');
}

const json = (value: unknown) =>
  encoder.encode(JSON.stringify(value, null, 2) + '\n');

export async function buildPack(
  input: PackInput,
  exportedAt = new Date().toISOString(),
) {
  const { originals, readings, decisions, revision } = input;
  if (!originals.length || originals.length > limits.originalCount)
    throw new Error('Invalid selection size');

  // Fail before reading large blobs into memory.
  let total = originals.reduce((sum, original) => sum + original.blob.size, 0);
  if (
    total > limits.payloadMiB * mebibyte ||
    originals.some(({ blob }) => blob.size > limits.entryMiB * mebibyte)
  )
    throw new Error('Selection exceeds export limits');

  const selection = originals.map((original) => ({
    original,
    path: 'originals/' + crypto.randomUUID(),
  }));

  const fields = selection.map(({ original, path }) => {
    const reading = readings.find(
      (row) => row.originalId === original.id && row.caseId === original.caseId,
    );
    const history = decisions.filter(
      (decision) => decision.caseId === original.caseId,
    );
    return {
      original: path,
      fields: reading
        ? reviewFields(reading.extraction).map((field) => {
            const decision = latestDecision(history, original.id, field.id);
            const state = reviewStatus(field, decision);
            const status =
              state === 'review.confirmed'
                ? 'confirmed'
                : state === 'review.unconfirmed'
                  ? 'needs-confirmation'
                  : 'unknown';
            const value = decision ? decision.value : field.value;
            const candidate = field.options
              .filter((option) => option.value === value)
              .reduce<(typeof field.options)[number] | undefined>(
                (best, option) =>
                  !best || option.confidence > best.confidence ? option : best,
                undefined,
              );
            return {
              field: field.id,
              kind: field.label,
              group: field.group,
              value,
              status,
              sourceSpan: candidate?.sourceSpan ?? null,
              candidates: field.options.map(
                ({ value, confidence, sourceSpan }) => ({
                  value,
                  confidence,
                  sourceSpan,
                }),
              ),
            };
          })
        : [],
    };
  });

  const events = selection
    .flatMap(({ original, path }) => [
      {
        at: original.importedAt,
        event: 'Evidence imported (app record)',
        path,
      },
      ...decisions
        .filter(
          (row) =>
            row.originalId === original.id && row.caseId === original.caseId,
        )
        .map((row) => ({
          at: row.decidedAt,
          event: 'Field reviewed (user action)',
          path,
        })),
    ])
    .sort((a, b) => a.at.localeCompare(b.at) || a.path.localeCompare(b.path));

  const generated = (
    path: string,
    role: Payload['role'],
    type: string,
    bytes: Payload['bytes'],
  ): Payload => ({
    path,
    role,
    type,
    bytes,
    capturedAt: exportedAt,
    captureProvenance: 'generated',
  });
  const derived = [
    generated(
      'extracted-fields.json',
      'extracted-fields',
      'application/json',
      json({ draft, originals: fields }),
    ),
    generated(
      'timeline.md',
      'timeline',
      'text/markdown',
      encoder.encode(
        '# Evidence timeline\n\n' +
          draft +
          '\n\n' +
          events
            .map(
              ({ at, event, path }) =>
                '- ' + at + ' · ' + event + ' · `' + path + '`',
            )
            .join('\n') +
          '\n',
      ),
    ),
  ];

  const archive: Zippable = {};
  const entries: (Omit<Payload, 'bytes'> & {
    byteLength: number;
    sha256: string;
  })[] = [];
  async function add({ bytes, ...entry }: Payload) {
    entries.push({
      ...entry,
      byteLength: bytes.length,
      sha256: await digest(bytes),
    });
    archive[entry.path] = bytes;
  }
  for (const payload of derived) {
    total += payload.bytes.length;
    if (
      payload.bytes.length > limits.entryMiB * mebibyte ||
      total > limits.payloadMiB * mebibyte
    )
      throw new Error('Derived evidence exceeds export limits');
    await add(payload);
  }
  for (const { original, path } of selection) {
    await add({
      path,
      role: 'original',
      type: original.blob.type || 'application/octet-stream',
      bytes: new Uint8Array(await original.blob.arrayBuffer()),
      capturedAt: null,
      captureProvenance: 'unknown',
      importedAt: original.importedAt,
    });
  }
  entries.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  const manifest = json({
    draft,
    formatVersion: 1,
    exportedAt,
    revision,
    entries,
  });
  if (total + manifest.length > limits.payloadMiB * mebibyte)
    throw new Error('Manifest exceeds export limits');
  archive['manifest.json'] = [
    manifest,
    { comment: 'sha256:' + (await digest(manifest)) },
  ];
  return zipSync(archive, { level: 0, mtime: new Date(1980, 0, 1) });
}
