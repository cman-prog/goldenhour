import { expect, test } from '@playwright/test';

test('the production scaffold loads without post-load network requests', async ({ page, baseURL }) => {
  if (!baseURL) throw new Error('Playwright baseURL is required');
  const appOrigin = new URL(baseURL).origin;
  const requests: string[] = [];
  const crossOriginRequests: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    requests.push(url);
    if (new URL(url).origin !== appOrigin) crossOriginRequests.push(url);
  });

  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Report financial fraud' })).toBeVisible();
  await expect(page.getByText('Ready to use offline.')).toBeVisible({ timeout: 60_000 });
  await page.waitForLoadState('networkidle');
  requests.length = 0;
  await page.waitForTimeout(2_000);
  expect.soft(crossOriginRequests, 'cross-origin requests during the test').toEqual([]);
  expect(requests, 'requests after the app settled').toEqual([]);

  const manifest = await page.request.get('manifest.webmanifest');
  expect(manifest.ok()).toBe(true);
  expect(await manifest.json()).toMatchObject({ name: 'GoldenHour' });
  const worker = await page.request.get('sw.js');
  expect(worker.headers()['content-type']).toContain('javascript');
});
