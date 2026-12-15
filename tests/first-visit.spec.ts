import { expect, test } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import sample from '../evals/demo/sample-receipt.json' with { type: 'json' };

test('a first visit installs the scoped PWA and supports offline OCR and the sample receipt', async ({
  page,
  context,
  baseURL,
}) => {
  test.setTimeout(120_000);
  if (!baseURL) throw new Error('Missing site URL');
  const site = new URL(baseURL);
  if (process.env.GOLDENHOUR_SITE_URL) expect(site.protocol).toBe('https:');
  const requests: string[] = [];
  context.on('request', (request) => {
    if (/^https?:/.test(request.url())) requests.push(request.url());
  });

  await page.goto('./');
  await expect(page.getByRole('link', { name: /^Call / })).toBeInViewport();
  await expect(page.getByText('Ready to use offline.')).toBeVisible({
    timeout: 75_000,
  });
  await expect
    .poll(() =>
      page.evaluate(() => navigator.serviceWorker.controller?.scriptURL),
    )
    .toBe(new URL('sw.js', site).href);
  const offlineAssets = await page.evaluate(async () => {
    const names = await caches.keys();
    const keys = await Promise.all(
      names.map(async (name) => (await caches.open(name)).keys()),
    );
    return keys.flat().map((entry) => new URL(entry.url).pathname);
  });
  for (const language of ['eng', 'hin', 'kan'])
    expect(offlineAssets).toContain(
      site.pathname + 'ocr/' + language + '.traineddata.gz',
    );
  expect(offlineAssets).toEqual(
    expect.arrayContaining([
      expect.stringMatching(/\/assets\/worker\.min-[^/]+\.js$/),
      expect.stringMatching(/\/assets\/tesseract-core-lstm\.wasm-[^/]+\.js$/),
      site.pathname + 'index.html',
    ]),
  );
  expect(offlineAssets.every((path) => path.startsWith(site.pathname))).toBe(
    true,
  );
  expect(requests.every((url) => url.startsWith(site.href))).toBe(true);

  const manifest = await page.request.get('manifest.webmanifest');
  expect(manifest.ok()).toBe(true);
  expect(await manifest.json()).toMatchObject({
    name: 'GoldenHour',
    start_url: './',
    scope: './',
    icons: expect.arrayContaining([
      expect.objectContaining({ sizes: '192x192' }),
      expect.objectContaining({ sizes: '512x512' }),
    ]),
  });

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('link', { name: /^Call / })).toBeInViewport();
  await expect(page.getByText('Ready to use offline.')).toBeVisible();
  const afterReload = requests.length;
  await page
    .getByRole('button', { name: 'Try with a sample receipt', exact: true })
    .click();
  await expect(
    page.getByText('Fictional receipt. Saving adds the sample to your case.'),
  ).toBeVisible();
  await expect(
    page.getByRole('textbox', { name: 'Paste the relevant text' }),
  ).toHaveValue(sample.input);
  await page.getByRole('button', { name: 'Use pasted text' }).click();
  const sampleRow = page.getByRole('article', {
    name: 'Transaction reference',
  });
  await expect(sampleRow).toContainText('000004218637');
  await expect(sampleRow).toContainText('Needs confirmation');
  await expect(sampleRow.getByText('Confirmed', { exact: true })).toHaveCount(
    0,
  );
  await page
    .getByRole('button', { name: 'Confirm Transaction reference' })
    .click();
  await expect(sampleRow.getByText('Confirmed', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Back to Call-Ready' }).click();
  await page.getByRole('button', { name: 'Screenshot', exact: true }).click();
  await page
    .locator('input[type=file]')
    .setInputFiles(
      fileURLToPath(
        new URL('./fixtures/synthetic-receipt.png', import.meta.url),
      ),
    );
  const firstScreenshot = page.locator('.evidence-card').filter({
    has: page.getByRole('heading', { name: 'Screenshot', exact: true }),
  });
  await expect(
    firstScreenshot.getByRole('article', { name: 'Recipient UPI ID' }),
  ).toContainText('tulip.fog@fakebank', { timeout: 45_000 });
  expect(
    requests.slice(afterReload),
    'requests during offline use after reload',
  ).toEqual([]);
});
