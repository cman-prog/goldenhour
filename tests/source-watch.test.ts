import { readFile } from 'node:fs/promises';
import { expect, test, vi } from 'vitest';
// @ts-expect-error The standalone Node CLI has no TypeScript declarations.
import * as sourceWatch from '../scripts/source-watch.mjs';

const { buildInventory, checkSources, renderSource } = sourceWatch;

const entries = [
  {
    ruleId: 'GH-fixture-one',
    source_url: 'https://sources.example.gov.in/faq',
    source_excerpt: 'Select “Example” here.',
  },
  {
    ruleId: 'GH-fixture-two',
    source_url: 'https://sources.example.gov.in/faq',
    source_excerpt: 'Two   synthetic\n steps.',
  },
  {
    ruleId: 'GH-fixture-three',
    source_url: 'https://sources.example.gov.in/other',
    source_excerpt: 'Synthetic example.',
  },
];

test('the inventory is the exact projection of every verified rule', async () => {
  const inventory = JSON.parse(
    await readFile(new URL('../data/sources.json', import.meta.url), 'utf8'),
  );
  expect(inventory).toEqual(await buildInventory());
  expect(inventory.length).toBeGreaterThan(0);
});

test('checks all excerpts for a loaded page once and ignores whitespace and quote style', async () => {
  const loadPage = vi
    .fn()
    .mockResolvedValueOnce({
      text: "Select 'Example' here.\nTwo\u00a0 synthetic  steps.",
    })
    .mockResolvedValueOnce({ text: 'Synthetic example.' });
  const report = await checkSources(entries, loadPage);
  expect(loadPage.mock.calls).toEqual([
    [entries[0].source_url],
    [entries[2].source_url],
  ]);
  expect(report.map((row: { status: string }) => row.status)).toEqual([
    'present',
    'present',
  ]);
});

test('marks a loaded source changed when at least one excerpt is missing', async () => {
  const [result] = await checkSources(entries.slice(0, 2), async () => ({
    text: 'Select "Example" here. The second instruction is different.',
  }));
  expect(result).toMatchObject({
    status: 'changed',
    excerpts: [
      { ruleId: 'GH-fixture-one', status: 'present' },
      { ruleId: 'GH-fixture-two', status: 'changed' },
    ],
  });
});

test.each([
  ['HTTP 403', { reason: 'HTTP 403', text: 'Select “Example” here.' }],
  ['HTTP 404', { reason: 'HTTP 404' }],
  ['Navigation timed out', { reason: 'Navigation timed out' }],
  [
    'Access, error or loading page',
    { title: 'Request Rejected', text: 'An automated access check failed.' },
  ],
  ['No readable page text', { text: '\n\u00a0' }],
])(
  'classifies %s as could-not-check even when text matches',
  async (reason, page) => {
    const [result] = await checkSources(entries.slice(0, 2), async () => page);
    expect(result).toMatchObject({
      status: 'could-not-check',
      reason,
      excerpts: [
        { ruleId: 'GH-fixture-one', status: 'could-not-check' },
        { ruleId: 'GH-fixture-two', status: 'could-not-check' },
      ],
    });
  },
);

test('takes a renderer HTTP error from the main response without reading the body', async () => {
  const mockedPage = {
    on: vi.fn(),
    locator: vi.fn(),
    goto: vi.fn().mockResolvedValue({ ok: () => false, status: () => 404 }),
  };
  const context = {
    route: vi.fn(),
    newPage: vi.fn().mockResolvedValue(mockedPage),
    close: vi.fn(),
  };
  const browser = { newContext: vi.fn().mockResolvedValue(context) };
  expect(await renderSource(browser, entries[0].source_url)).toEqual({
    reason: 'HTTP 404',
  });
  expect(mockedPage.locator).not.toHaveBeenCalled();
  expect(context.close).toHaveBeenCalledOnce();
});

test('preserves matching excerpts if another needs page data that failed', async () => {
  const [result] = await checkSources(entries.slice(0, 2), async () => ({
    text: 'Select “Example” here.',
    incomplete: 'An official page-data request failed',
  }));
  expect(result).toMatchObject({
    status: 'could-not-check',
    reason: 'An official page-data request failed',
    excerpts: [
      { ruleId: 'GH-fixture-one', status: 'present' },
      { ruleId: 'GH-fixture-two', status: 'could-not-check' },
    ],
  });
});
