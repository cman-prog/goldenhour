import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { App, CallAction } from '../src/App';
import en from '../i18n/en.json';
import hi from '../i18n/hi.json';
import kn from '../i18n/kn.json';
import { message } from '../src/messages';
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
  expect(markup).toContain('href="tel:' + number + '">Call ' + number + '</a>');
  expect(markup).toContain('You can call without filling in details here.');
  expect(markup).not.toContain('<input');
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
