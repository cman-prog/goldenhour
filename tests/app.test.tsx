import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test, vi } from 'vitest';
import { App, CallAction } from '../src/App';
import { HomeGuidance } from '../src/home';
import { createRuleLoader, resolveRule } from '../src/rules';
import en from '../i18n/en.json';
import hi from '../i18n/hi.json';
import kn from '../i18n/kn.json';
import { message } from '../src/messages';
import { latestDecision } from '../src/case-store';
import { reviewFields, reviewStatus } from '../src/review-fields';
import { extractText } from '../src/extract';
import type { RuleResolution } from '../src/rules';

const number = '0000012345';
const phone: RuleResolution = {
  kind: 'verified',
  value: { kind: 'phone', number },
  sourceUrl: 'https://rule.example',
  verifiedOn: '2026-12-01',
  reviewPending: false,
};

test('launches with a dial link whose accessible name and target use the same resolved rule', () => {
  const ids: string[] = [];
  const markup = renderToStaticMarkup(
    <App
      rules={(id) => {
        ids.push(id);
        return id === 'GH-01' ? phone : { kind: 'unavailable' };
      }}
    />,
  );
  expect(ids).toContain('GH-01');
  expect(markup).toContain('Report financial fraud');
  expect(markup).toContain('href="tel:' + number + '">');
  expect(markup).toContain('</svg>Call ' + number + '</a>');
  expect(markup).toContain('You can call without filling in details here.');
  expect(markup).not.toContain('<input');
  expect(markup).toContain('Add evidence');
  expect(markup).toContain('Other reporting options');
  expect(markup).not.toContain('Call did not connect');
  expect(markup).not.toContain('Open case');
});

test('an unavailable or source-only phone rule exposes no dial control', () => {
  const markup = renderToStaticMarkup(
    <App
      rules={(id) =>
        id === 'GH-01'
          ? { kind: 'source-link', href: 'https://rule.example' }
          : { kind: 'unavailable' }
      }
    />,
  );
  expect(markup).toContain('The verified helpline number is unavailable.');
  expect(markup).toContain('Back to case');
  expect(markup).not.toContain('tel:');
});

test('a withdrawn helpline leaves the verified portal primary online and explains offline access', () => {
  const portalUrl = 'https://portal.example/report';
  const portal: RuleResolution = { ...phone, value: { kind: 'url', url: portalUrl } };
  const alternate: RuleResolution = { ...phone, value: { kind: 'text', text: 'Fixture support for portal reporting' } };
  const rules: typeof resolveRule = (id) =>
    id === 'GH-04' ? portal : id === 'GH-06' ? alternate : { kind: 'unavailable' };
  vi.stubGlobal('navigator', { onLine: true });
  try {
    const online = renderToStaticMarkup(<App rules={rules} />);
    expect(online).toContain('class="action primary" href="' + portalUrl + '"');
    expect(online).not.toContain('tel:');
    expect(online.match(/class="action primary"/g)).toHaveLength(1);

    vi.stubGlobal('navigator', { onLine: false });
    const offline = renderToStaticMarkup(<App rules={rules} />);
    expect(offline).not.toContain(portalUrl);
    expect(offline).toContain('The portal needs internet access.');
    expect(offline).toMatch(/class="action primary"[^>]*><span[^>]*>Back to case/);
    expect(offline.match(/class="action primary"/g)).toHaveLength(1);
  } finally {
    vi.unstubAllGlobals();
  }
});

test.each(['hi', 'kn'] as const)(
  'pending %s call translations use English while other controls can stay local',
  (locale) => {
    const markup = renderToStaticMarkup(
      <CallAction locale={locale} rule={phone} />,
    );
    expect(markup).toContain(
      'lang="en" href="tel:' + number + '">Call ' + number + '</a>',
    );
    expect(markup).toContain(message(locale, 'common.englishFallback').text);
    expect(message(locale, 'language.open')).toMatchObject({
      lang: locale,
      fallback: false,
    });
  },
);

test.each(['hi', 'kn'] as const)('PS-01 uses labelled English fallback for pending %s deletion copy', (locale) => {
  const keys = (Object.keys(en) as (keyof typeof en)[]).filter((key) => key.startsWith('case.delete'));
  expect(keys).toContain('case.deleteConfirm');
  for (const key of keys) {
    expect(message(locale, key), key).toMatchObject({ lang: 'en', fallback: true });
  }
});

test('all translations preserve the canonical catalogue keys and placeholders', () => {
  const placeholders = (value: string) =>
    (value.match(/\{\w+\}/g) ?? []).sort();
  for (const catalogue of [hi, kn]) {
    expect(Object.keys(catalogue).sort()).toEqual(Object.keys(en).sort());
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(placeholders(catalogue[key]), key).toEqual(placeholders(en[key]));
    }
  }
});

test('a recognized payment value has no confirmed status before its own recorded decision', () => {
  const fields = reviewFields(
    extractText('UTR: 863297415026\nAmount paid: INR 720.50'),
  );
  const reference = fields.find((field) => field.label === 'review.reference')!;
  const amount = fields.find((field) => field.label === 'review.amount')!;
  expect(reviewStatus(reference)).toBe('review.unconfirmed');
  expect(reviewStatus(amount)).toBe('review.unconfirmed');
  expect(reviewStatus(reference, { value: reference.value })).toBe(
    'review.confirmed',
  );
  expect(reviewStatus(amount)).toBe('review.unconfirmed');
  expect(reviewStatus(reference, { value: null })).toBe('common.unknown');
});

test('the latest decision is scoped to the original and field and can revoke a confirmation', () => {
  const entry = {
    id: 'decision',
    caseId: 'case',
    originalId: 'receipt',
    field: 'review.reference',
    decidedAt: '2026-12-12T00:00:00Z',
  };
  const confirm = {
    ...entry,
    id: 'confirm',
    value: '863297415026',
    revision: 5,
  };
  const unknown = { ...entry, id: 'unknown', value: null, revision: 6 };
  expect(
    latestDecision([unknown, confirm], 'receipt', 'review.reference'),
  ).toEqual(unknown);
  expect(
    latestDecision([unknown, confirm], 'other', 'review.reference'),
  ).toBeUndefined();
  expect(
    latestDecision([unknown, confirm], 'receipt', 'review.amount'),
  ).toBeUndefined();
});

function guidanceFixture() {
  const row = {
    applies_to: { description: 'Synthetic test scope' },
    source_excerpt: 'Synthetic test source',
    verified_on: '2026-12-01',
    verified_by: 'codex',
    status: 'verified',
    verification_result: 'pass',
  };
  const rules = createRuleLoader({
    'reporting.json': [
      {
        ...row,
        id: 'GH-03',
        source_url: 'https://bank.example/rule',
        value: { kind: 'text', text: 'Synthetic bank instruction' },
      },
      {
        ...row,
        id: 'GH-09',
        source_url: 'https://portal.example/rule',
        value: {
          kind: 'window',
          amount: 17,
          unit: 'hours',
          starts_after: 'sms-acknowledgement',
        },
      },
      {
        ...row,
        id: 'GH-26',
        source_url: 'https://tracking.example/reference',
        status: 'unverified',
        verification_result: 'partial',
        value: null,
        verified_by: null,
        resolve_hint: 'Withheld tracking instruction',
      },
    ],
  });
  return {
    locale: 'en' as const,
    context: { asOf: '2026-12-13' },
    call: phone,
    rules,
  };
}

test('verified next steps use loader values and sources without adding an SMS instruction', () => {
  const props = guidanceFixture();
  const guidance = renderToStaticMarkup(<HomeGuidance {...props} />);
  expect(guidance).toContain('Synthetic bank instruction');
  expect(guidance).toContain('https://bank.example/rule');
  expect(guidance).toContain('17 hours');
  expect(guidance).toContain('https://portal.example/rule');
  expect(guidance).not.toContain('Use your SMS acknowledgement number.');
});

test('unverified next steps show their official source without guidance or timing', () => {
  const props = guidanceFixture();
  const guidance = renderToStaticMarkup(<HomeGuidance {...props} />);
  const references = renderToStaticMarkup(<HomeGuidance {...props} footer />);
  expect(references).toContain('https://tracking.example/reference');
  const trackingCard = guidance
    .split('</article>')
    .find((card) => card.includes('Complaint tracking'));
  expect(trackingCard).toBeDefined();
  expect(trackingCard).toContain('href="https://tracking.example/reference"');
  expect(trackingCard).toContain('Official source');
  expect(trackingCard).not.toMatch(/<details|<p(?:[ >])|\bwithin\b|\bhours?\b|Withheld tracking instruction/);
});

test('the live home has source references for conditional rules without case context', () => {
  const context = { asOf: '2026-12-13' };
  const guidance = renderToStaticMarkup(
    <HomeGuidance
      locale='en'
      rules={resolveRule}
      context={context}
      call={resolveRule('GH-01', context)}
    />,
  );
  const bank = resolveRule('GH-03', {
    ...context,
    includeSourceForInapplicable: true,
  });
  const portal = resolveRule('GH-09', {
    ...context,
    includeSourceForInapplicable: true,
  });
  if (bank.kind !== 'source-link' || portal.kind !== 'source-link')
    throw new Error('Expected source-only guidance');
  expect(guidance).toContain(bank.href);
  expect(guidance).toContain(portal.href);
  expect(guidance).not.toContain('within');
  expect(guidance).not.toContain('<details');
});

test('PS-02 uses Indian calendar days and respects replacement, expiry and withdrawal', () => {
  const row = {
    id: 'GH-01',
    value: phone.value,
    applies_to: { description: 'Synthetic helpline' },
    source_url: phone.sourceUrl,
    source_excerpt: 'Synthetic phone evidence',
    verified_on: '2026-12-01',
    verified_by: 'codex',
    status: 'verified',
    verification_result: 'pass',
  };
  const render = (changes = {}) => renderToStaticMarkup(
    <App rules={createRuleLoader({ fixture: [{ ...row, ...changes }] })} />,
  );
  const warning = 'Verification is old. Check this number at the official source.';
  vi.useFakeTimers();
  try {
    vi.setSystemTime(new Date('2026-12-30T18:29:59Z'));
    expect(render()).not.toContain(warning);
    vi.setSystemTime(new Date('2026-12-30T18:30:00Z'));
    expect(render()).toContain(warning);
    expect(render()).toContain('href="' + phone.sourceUrl + '"');
    expect(render()).toContain('Verified on 2026-12-01');
    expect(render({ lifecycle: 'review-pending' })).toContain('Source review pending');
    const replacement = render({
      verified_on: '2026-12-31',
      value: { kind: 'phone', number: '0000054321' },
    });
    expect(replacement).not.toContain(warning);
    expect(replacement).toContain('tel:0000054321');
    expect(replacement).not.toContain(number);
    for (const state of [{ expires_on: '2026-12-31' }, { lifecycle: 'withdrawn' }]) {
      const unavailable = render(state);
      expect(unavailable).not.toContain('tel:');
      expect(unavailable).not.toContain(warning);
    }
    for (const locale of ['hi', 'kn'] as const) {
      expect(message(locale, 'call.stale')).toMatchObject({
        lang: 'en', fallback: true, text: warning,
      });
    }
  } finally {
    vi.useRealTimers();
  }
});
