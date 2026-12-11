import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import type * as ExtractionModule from '../src/extract';
import type { ScreenshotExtractor } from '../src/extract';

test.use({ serviceWorkers: 'block' });

test('extracts a synthetic screenshot and pasted text after going offline without network requests', async ({
  page,
  context,
}) => {
  test.setTimeout(60_000);
  const manifest = JSON.parse(
    readFileSync(
      new URL('../dist/.vite/manifest.json', import.meta.url),
      'utf8',
    ),
  );
  const entry = '/' + manifest['src/extract/index.ts'].file;
  await page.goto('/');
  const rejectedWhileUnprepared = await page.evaluate(async (entry) => {
    const { prepareScreenshotExtractor } = (await import(
      entry
    )) as typeof ExtractionModule;
    return prepareScreenshotExtractor().then(
      () => false,
      () => true,
    );
  }, entry);
  expect(rejectedWhileUnprepared).toBe(true);

  const extractor = await page.evaluateHandle(async (entry) => {
    const { prepareScreenshotExtractor, extractText } = (await import(
      entry
    )) as typeof ExtractionModule;
    return {
      screenshotExtractor: await prepareScreenshotExtractor({
        installMissing: true,
      }),
      extractText,
    };
  }, entry);
  const requests: string[] = [];
  context.on('request', (request) => {
    if (/^https?:/.test(request.url())) requests.push(request.url());
  });
  await context.route('**/*', (route) => route.abort());
  await context.setOffline(true);

  const {
    screenshotResult,
    pastedResult,
    cancelled,
    stale,
    localeAmounts,
    missing,
  } = await page.evaluate(
    async (extractor: {
      screenshotExtractor: ScreenshotExtractor;
      extractText: typeof ExtractionModule.extractText;
    }) => {
      const canvas = document.createElement('canvas');
      canvas.width = 1050;
      canvas.height = 300;
      const image = canvas.getContext('2d')!;
      image.fillStyle = 'white';
      image.fillRect(0, 0, canvas.width, canvas.height);
      image.fillStyle = 'black';
      image.font = '32px monospace';
      const lines = [
        'UPI payment complete',
        'UTR: 863297415026',
        'Amount paid: INR 720.50',
        'Recipient UPI ID: tulip.fog@fakebank',
        'Paid at: 09 Dec 2026 12:08:00 IST',
      ];
      for (const [i, line] of lines.entries())
        image.fillText(line, 32, 52 + i * 46);
      const screenshot = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) =>
          blob ? resolve(blob) : reject(new Error('Screenshot fixture failed')),
        );
      });

      const signal = new AbortController();
      const pending = extractor.screenshotExtractor.extractScreenshot(
        screenshot,
        { signal: signal.signal },
      );
      signal.abort();
      const cancelled = await pending.then(
        () => false,
        (error: Error) => error.name === 'AbortError',
      );
      const stale = await extractor.screenshotExtractor
        .extractScreenshot(screenshot, {
          isCurrent: () => false,
        })
        .then(
          () => false,
          (error: Error) => error.name === 'AbortError',
        );

      const screenshotResult =
        await extractor.screenshotExtractor.extractScreenshot(screenshot);
      const localeAmounts = [];
      for (const locale of ['hi', 'kn'] as const) {
        const result = await extractor.screenshotExtractor.extractScreenshot(
          screenshot,
          { locale },
        );
        localeAmounts.push(result.amount.value);
      }

      // Eviction must leave OCR unavailable without attempting a download.
        for (const key of await caches.keys()) {
          const cache = await caches.open(key);
          for (const request of await cache.keys()) await cache.delete(request);
        }
      const missing = await extractor.screenshotExtractor
        .extractScreenshot(screenshot)
        .then(
          () => false,
          (error: Error) => error.name === 'OcrUnavailableError',
        );

      return {
        screenshotResult,
        pastedResult: extractor.extractText(
          'Phone: 0000017428\nhttps://paper-kite-help.invalid/ticket',
        ),
        cancelled,
        stale,
        localeAmounts,
        missing,
      };
    },
    extractor,
  );
  expect(screenshotResult.utr).toMatchObject({
    value: '863297415026',
    state: 'needs-confirmation',
    sourceSpan: { kind: 'image', frame: 0 },
  });
  expect(screenshotResult.utr.sourceSpan).toMatchObject({
    x: expect.any(Number),
    width: expect.any(Number),
  });
  expect(screenshotResult.amount.value).toBe('720.50');
  expect(screenshotResult.beneficiary.upi.value).toBe('tulip.fog@fakebank');
  expect(screenshotResult.timestamp.value).toBe('2026-12-09T12:08:00+05:30');
  expect(pastedResult.phones[0].value).toBe('0000017428');
  expect(pastedResult.urls[0].value).toBe(
    'https://paper-kite-help.invalid/ticket',
  );
  expect(cancelled).toBe(true);
  expect(stale).toBe(true);
  expect(localeAmounts).toEqual(['720.50', '720.50']);
  expect(missing).toBe(true);
  expect(requests).toEqual([]);
});
