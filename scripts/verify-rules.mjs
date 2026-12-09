import console from 'node:console';
import { readdirSync, readFileSync } from 'node:fs';
import process from 'node:process';
import { URL } from 'node:url';
import { parseRuleFiles } from '../src/rules/schema.ts';

try {
  const dir = new URL('../data/rules/', import.meta.url);
  const files = Object.fromEntries(
    readdirSync(dir).filter((name) => name.endsWith('.json')).sort().map((name) => {
      const path = 'data/rules/' + name;
      try {
        return [path, JSON.parse(readFileSync(new URL(name, dir), 'utf8'))];
      } catch (error) {
        throw new Error(path + ': ' + error.message, { cause: error });
      }
    }),
  );
  const rules = parseRuleFiles(files);
  const verified = rules.filter((rule) => rule.status === 'verified').length;
  console.log('Validated %d rules (%d verified, %d unverified).', rules.length, verified, rules.length - verified);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
