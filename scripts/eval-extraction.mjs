import console from 'node:console';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { isDeepStrictEqual } from 'node:util';
import { fileURLToPath, URL } from 'node:url';
import { parseEvidence } from '../src/extract/parse.ts';

const fields = [
  'utr',
  'amount',
  'timestamp',
  'beneficiary.upi',
  'beneficiary.account',
  'beneficiary.ifsc',
  'phones',
  'urls',
];
const stats = Object.fromEntries(
  fields.map((field) => [field, { matched: 0, total: 0, populated: 0 }]),
);
const failures = [];
const caseArgument = process.argv
  .slice(2)
  .find((argument) => !argument.startsWith('--'));
const caseDirectory = caseArgument
  ? resolve(process.cwd(), caseArgument)
  : fileURLToPath(new URL('../evals/seed/', import.meta.url));

function readField(record, path) {
  return path.split('.').reduce((value, key) => value?.[key], record);
}

function check(id, field, actual, expected) {
  const entry = stats[field];
  entry.total += 1;
  if (Array.isArray(expected) ? expected.length > 0 : expected !== null)
    entry.populated += 1;
  if (isDeepStrictEqual(actual, expected)) entry.matched += 1;
  else failures.push({ id, field, actual, expected });
}

const cases = readdirSync(caseDirectory)
  .filter((file) => file.endsWith('.json'))
  .sort();
if (!cases.length) throw new Error('No extraction seed cases');
for (const name of cases) {
  const fixture = JSON.parse(readFileSync(resolve(caseDirectory, name), 'utf8'));
  if (fixture.synthetic !== true)
    throw new Error('Expected a synthetic fixture: ' + name);
  const { expected, input, id } = fixture;
  const result = parseEvidence(
    input.text,
    undefined,
    input.kind === 'ocr_text',
  );

  for (const field of fields) {
    const actual = readField(result, field);
    check(
      id,
      field,
      Array.isArray(actual) ? actual.map(({ value }) => value) : actual?.value,
      readField(expected, field),
    );
  }

  const labelled = expected.transactions ?? [];
  for (
    let index = 0;
    index < Math.max(labelled.length, result.transactions.length);
    index++
  ) {
    for (const field of fields.slice(0, -2)) {
      check(
        id + ' transaction ' + (index + 1),
        field,
        readField(result.transactions[index], field)?.value,
        readField(labelled[index], field),
      );
    }
  }
}

const measure = process.argv.includes('--measure');
const thresholds = measure
  ? null
  : JSON.parse(
      readFileSync(
        new URL('../evals/thresholds.json', import.meta.url),
        'utf8',
      ),
    ).extraction_exact_match_minimum;
if (caseArgument) {
  console.log(
    '%d cases from %s (text parser, including simulated OCR)',
    cases.length,
    caseArgument,
  );
} else {
  console.log(
    '%d seed cases (text parser, including simulated OCR)',
    cases.length,
  );
}
for (const [name, { matched, total, populated }] of Object.entries(stats)) {
  const score = matched / total;
  const minimum = thresholds?.[name];
  console.log(
    '%s: %d/%d (%s%%), %d populated',
    name,
    matched,
    total,
    (score * 100).toFixed(1),
    populated,
  );
  if (
    !measure &&
    (!Number.isFinite(minimum) || minimum < 0 || minimum > 1 || score < minimum)
  ) {
    console.error(
      'Missing, invalid or unmet exact-match minimum for %s: %s',
      name,
      minimum,
    );
    process.exitCode = 1;
  }
}
for (const failure of failures) console.log(failure);
