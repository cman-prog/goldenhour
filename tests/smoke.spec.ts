import { expect, test } from '@playwright/test';

test('the production scaffold loads', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'GoldenHour' })).toBeVisible();
  const manifest = await page.request.get('/manifest.webmanifest');
  expect(manifest.ok()).toBe(true);
  expect(await manifest.json()).toMatchObject({ name: 'GoldenHour' });
  const worker = await page.request.get('/sw.js');
  expect(worker.headers()['content-type']).toContain('javascript');
});
