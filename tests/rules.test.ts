import { describe, expect, it } from 'vitest';
import { createRuleLoader, resolveRule } from '../src/rules';
import { parseRuleFiles } from '../src/rules/schema';
import reporting from '../data/rules/reporting.json';

const today = { asOf: '2026-12-08' };
const fixture = {
  id: 'fixture',
  value: { kind: 'phone', number: '00000' },
  applies_to: { description: 'Synthetic phone rule' },
  source_url: 'https://example.invalid/',
  source_excerpt: 'Synthetic excerpt',
  verified_on: '2026-12-04',
  verified_by: 'codex',
  status: 'verified',
  verification_result: 'pass',
};

describe('rule schema', () => {
  it.each(['id', 'value', 'applies_to', 'source_url', 'source_excerpt', 'verified_on', 'verified_by', 'status'])(
    'rejects a missing %s property',
    (key) => {
      const record: Record<string, unknown> = { ...fixture };
      delete record[key];
      expect(() => parseRuleFiles({ rules: [record] })).toThrow('missing ' + key);
    },
  );

  it.each([
    { source_url: 'javascript:alert(1)' },
    { source_url: 'https://person@example.invalid' },
    { source_excerpt: 'x'.repeat(201) },
    { verified_on: '2026-02-30' },
    { source_excerpt: null },
    { verification_result: 'partial' },
    { status: 'unverified' },
    { effective_from: '2027-01-01', effective_to: '2027-01-01' },
  ])('rejects invalid metadata or values (%j)', (overrides) => {
    expect(() => parseRuleFiles({ rules: [{ ...fixture, ...overrides }] })).toThrow();
  });

  it('rejects duplicate rule IDs across files and empty bundles', () => {
    expect(() => parseRuleFiles({ a: [fixture], b: [fixture] })).toThrow('duplicate id');
    expect(() => parseRuleFiles({})).toThrow('No rule data found');
  });
});

describe('rule loader', () => {
  it('returns typed values and provenance from bundled rules', () => {
    const helpline = reporting.find((rule) => rule.id === 'GH-01')!;
    expect(resolveRule('GH-01', today)).toMatchObject({
      kind: 'verified',
      value: { kind: 'phone', number: expect.stringMatching(/^\d+$/) },
      sourceUrl: expect.stringMatching(/^https:/),
      verifiedOn: helpline.verified_on,
    });
    expect(resolveRule('GH-04', today)).toMatchObject({ kind: 'verified', value: { kind: 'url' } });
    expect(resolveRule('GH-17', today)).toMatchObject({
      kind: 'verified',
      value: { kind: 'details', fields: ['name', 'mobile-number', 'address', 'transaction-details'] },
    });
  });

  it('returns references without a value for partial or unfetched evidence', () => {
    for (const id of ['GH-02', 'GH-25b']) {
      const rule = resolveRule(id, today);
      expect(rule).toEqual({ kind: 'source-link', href: expect.stringMatching(/^https:/) });
    }
    expect(resolveRule('GH-10', today)).toEqual({ kind: 'unavailable' });
    expect(resolveRule('GH-05a', today)).toEqual({ kind: 'unavailable' });
  });

  it('provides the follow-up window only with the SMS acknowledgement condition', () => {
    expect(resolveRule('GH-09', today)).toEqual({ kind: 'unavailable' });
    expect(resolveRule('GH-09', { ...today, conditions: ['helpline-report-with-sms'] }))
      .toMatchObject({ kind: 'verified', value: { kind: 'window', starts_after: 'sms-acknowledgement' } });
  });

  it.each([
    ['commercial-bank', 'GH-03', 'GH-15e', 'GH-28CB-02'],
    ['payments-bank', 'GH-03a', 'GH-15f', 'GH-28PB-02'],
  ] as const)('enforces transaction scope and the date boundary for %s', (institution, old, amendment, partial) => {
    const before = {
      asOf: '2026-12-31', transactionDate: '2026-12-31', institution,
      transactionTypes: ['electronic-banking', 'unauthorised-electronic-banking'] as const,
    };
    const after = { ...before, asOf: '2027-01-01', transactionDate: '2027-01-01' };
    const coerced = {
      ...after,
      transactionTypes: ['electronic-banking', 'fraudulent-electronic-banking'] as const,
    };
    expect(resolveRule(old, before).kind).toBe('verified');
    expect(resolveRule(old, after).kind).toBe('unavailable');
    expect(resolveRule(old, { ...before, asOf: after.asOf }).kind).toBe('verified');
    expect(resolveRule(amendment, before).kind).toBe('unavailable');
    expect(resolveRule(amendment, { ...after, asOf: before.asOf }).kind).toBe('unavailable');
    expect(resolveRule(amendment, { ...after, transactionDate: undefined }).kind).toBe('unavailable');
    expect(resolveRule(amendment, { ...after, institution: undefined }).kind).toBe('unavailable');
    expect(resolveRule(amendment, { ...after, transactionTypes: undefined }).kind).toBe('unavailable');
    expect(resolveRule(amendment, after).kind).toBe('verified');
    expect(resolveRule(old, { ...coerced, transactionDate: before.transactionDate }).kind)
      .toBe('unavailable');
    expect(resolveRule(partial, { ...coerced, asOf: before.asOf }).kind).toBe('unavailable');
    expect(resolveRule(partial, coerced)).toEqual({
      kind: 'source-link', href: expect.stringMatching(/^https:/),
    });
  });

  it('preserves the previously verified value and date after an inconclusive recheck', () => {
    const load = createRuleLoader({ rules: [{ ...fixture, lifecycle: 'review-pending' }] });
    expect(load(fixture.id, { asOf: '2030-01-01' })).toEqual({
      kind: 'verified', value: fixture.value, sourceUrl: fixture.source_url,
      verifiedOn: fixture.verified_on, reviewPending: true,
    });
  });

  it.each([
    { lifecycle: 'withdrawn' },
    { lifecycle: 'corrected' },
    { expires_on: today.asOf },
  ])('suppresses confirmed invalid rules and their links (%j)', (overrides) => {
    const load = createRuleLoader({ rules: [{ ...fixture, ...overrides }] });
    expect(load(fixture.id, today)).toEqual({ kind: 'unavailable' });
  });
});
