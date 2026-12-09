import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseRuleFiles } from '../src/rules/schema';

const research = new URL('../docs/research/', import.meta.url);

function readRows(name: string): Map<string, string[]> {
  const contents = readFileSync(new URL(name, research), 'utf8');
  return new Map(contents.split('\n').filter((line) => line.startsWith('| GH-')).map((line) => {
    const [id, ...fields] = line.slice(1, -1).split('|').map((cell) => cell.trim());
    return [id, fields];
  }));
}

it('imports only report passes as verified and retains each ledger row’s own provenance', () => {
  const rules = parseRuleFiles(
    import.meta.glob('../data/rules/*.json', { eager: true, import: 'default' }),
  );
  const ledger = readRows('claim-ledger.md');
  const report = readRows('verification-report.md');
  expect(rules.map(({ id }) => id).sort()).toEqual([...ledger.keys()].sort());

  for (const rule of rules) {
    const [, ledgerStatus, link, excerpt, date] = ledger.get(rule.id)!;
    const result = report.get(rule.id)?.[0] ?? 'not-verified';
    expect(rule.verification_result, rule.id).toBe(result);
    expect(rule.status, rule.id).toBe(
      ledgerStatus === 'VERIFIED' && result === 'pass' ? 'verified' : 'unverified',
    );
    expect(rule.source_url, rule.id).toBe(/\]\((https:\/\/.*)\)$/.exec(link)?.[1] ?? null);
    expect(rule.source_excerpt, rule.id).toBe(excerpt === '—' ? null : excerpt);
    expect(rule.verified_on, rule.id).toBe(date === '—' ? null : date);
    if (rule.status === 'unverified') expect(rule.value, rule.id).toBeNull();
    if (/^GH-(15[ef]$|28(?:CB|PB)-)/.test(rule.id)) {
      expect(rule.effective_from, rule.id).toBe('2027-01-01');
    }
  }
});
