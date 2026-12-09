import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

const root = fileURLToPath(new URL('../', import.meta.url));
const loader = join(root, 'src', 'rules');
const patterns = [
  /\b1930\b/,
  /cybercrime\.gov\.in/i,
  /\btel:\s*\+?\d/i,
  /(?<!\w)\+?(?:\(?\d[\s().-]*){6,}\d(?!\w)/u,
];

function inspect(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (path === loader) return [];
    if (entry.isDirectory()) return inspect(path);
    return readFileSync(path, 'utf8').split('\n').flatMap((line, index) => {
      const withoutDates = line.replace(/\b\d{4}-\d{2}-\d{2}\b/g, '');
      return patterns.some((pattern) => pattern.test(withoutDates))
        ? [relative(root, path) + ':' + (index + 1)]
        : [];
    });
  });
}

it('keeps hard-coded helpline numbers, portal domains and phone literals out of app and locale files', () => {
  expect([...inspect(join(root, 'src')), ...inspect(join(root, 'i18n'))]).toEqual([]);
});
