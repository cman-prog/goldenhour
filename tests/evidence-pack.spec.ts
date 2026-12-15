import { expect, test, type Page } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { strFromU8, unzipSync } from 'fflate';

const synthetic = {
  synthetic: true,
  name: 'Synthetic Indigo Juniper',
  mobile: '0000098765',
  address: 'Synthetic Lantern Address',
  pasted: 'UTR: 619348172504\nAmount paid: INR 57.80',
  excluded: 'Synthetic Ember Excluded Original',
  corrected: '863297415027',
};
const fixture = fileURLToPath(
  new URL('./fixtures/synthetic-receipt.png', import.meta.url),
);
const hash = (bytes: Uint8Array) =>
  createHash('sha256').update(bytes).digest('hex');

async function holdNextWorker(page: Page) {
  await page.evaluate(() => {
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (message) {
      Worker.prototype.postMessage = post;
      document.documentElement.dataset.packHeld = 'true';
      window.addEventListener('release-pack', () => post.call(this, message), {
        once: true,
      });
    };
    delete document.documentElement.dataset.packHeld;
  });
}
const held = (page: Page) =>
  expect(page.locator('html')).toHaveAttribute('data-pack-held', 'true');

test('downloads chosen originals offline, preserves review status and excludes preparation details', async ({
  page,
  context,
}, testInfo) => {
  test.setTimeout(90000);
  await page.goto('/prepare.html');
  await page
    .getByRole('button', { name: 'Prepare offline screenshot reading' })
    .click();
  await expect(
    page.getByText('Screenshot reading is ready offline.'),
  ).toBeVisible({ timeout: 45000 });
  await page.goto('/');
  await expect(page.getByText('No evidence added yet.')).toBeVisible();
  const requests: string[] = [];
  context.on('request', (request) => {
    if (/^https?:/.test(request.url())) requests.push(request.url());
  });
  await context.setOffline(true);

  await page.getByRole('button', { name: 'Prepare for the call' }).click();
  for (const [label, value] of [
    ['Name', synthetic.name],
    ['Mobile number', synthetic.mobile],
    ['Address', synthetic.address],
  ]) {
    await page
      .getByRole('button', { name: 'Edit ' + label, exact: true })
      .click();
    await page.getByRole('textbox', { name: label, exact: true }).fill(value);
    await page.getByRole('button', { name: 'Use this detail' }).click();
    await expect(page.getByText(value, { exact: true })).toBeVisible();
  }
  await page.getByRole('button', { name: 'Back', exact: true }).click();

  await page.getByRole('button', { name: 'Screenshot', exact: true }).click();
  await page.locator('input[type=file]').setInputFiles(fixture);
  const reference = page.getByRole('article', {
    name: 'Transaction reference',
  });
  await expect(reference).toBeVisible({ timeout: 45000 });
  await reference
    .getByRole('button', { name: 'Edit Transaction reference' })
    .click();
  await reference
    .getByRole('textbox', { name: 'Edit Transaction reference' })
    .fill(synthetic.corrected);
  await reference
    .getByRole('button', { name: 'Confirm Transaction reference' })
    .click();
  await expect(reference.getByText('Confirmed', { exact: true })).toBeVisible();
  const home = () =>
    page.getByRole('button', { name: 'Back to Call-Ready' }).click();
  await home();

  for (const text of [synthetic.pasted, synthetic.excluded]) {
    await page
      .getByRole('button', { name: 'Pasted text', exact: true })
      .click();
    await page
      .getByRole('textbox', { name: 'Paste the relevant text' })
      .fill(text);
    await page.getByRole('button', { name: 'Use pasted text' }).click();
    await expect(
      page.getByRole('heading', { name: 'Review evidence' }),
    ).toBeVisible();
    await home();
  }

  // Compare the exported hashes to the actual stored blobs, independently of the fixture.
  const stored = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('goldenhour-cases');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      const originals = await new Promise<
        { kind: string; blob: Blob; importedAt: string }[]
      >((resolve, reject) => {
        const request = db
          .transaction('originals')
          .objectStore('originals')
          .getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      return await Promise.all(
        originals.map(async ({ kind, blob, importedAt }) => {
          const bytes = new Uint8Array(
            await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()),
          );
          return {
            kind,
            importedAt,
            sha256: Array.from(bytes, (byte) =>
              byte.toString(16).padStart(2, '0'),
            ).join(''),
          };
        }),
      );
    } finally {
      db.close();
    }
  });
  expect(stored).toHaveLength(3);
  const dial = page.getByRole('link', { name: /^Call / });
  await expect(dial).toBeInViewport();
  await expect(page.locator('.primary')).toHaveCount(1);
  await page.getByRole('button', { name: 'Saved evidence' }).click();
  const exportAction = page.getByRole('button', {
    name: 'Export evidence pack',
  });
  await expect(exportAction).not.toHaveClass(/primary/);
  await exportAction.click();
  const download = page.getByRole('button', { name: 'Download ZIP' });
  await expect(download).toBeDisabled();
  const select = async () => {
    await page.getByRole('checkbox', { name: /Screenshot/ }).check();
    const textChoices = page.getByRole('checkbox', { name: /Pasted text/ });
    await expect(textChoices).toHaveCount(2);
    await textChoices.first().check();
  };
  await select();

  const downloads: string[] = [];
  page.on('download', (item) => downloads.push(item.suggestedFilename()));
  await holdNextWorker(page);
  await download.click();
  await held(page);
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(
    page.getByText('Export cancelled. Your evidence is still saved.'),
  ).toBeVisible();
  await expect(download).toBeEnabled();
  expect(downloads).toEqual([]);

  await holdNextWorker(page);
  await download.click();
  await held(page);
  // Simulate a write committed by another tab at the same database.
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('goldenhour-cases');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const tx = db.transaction('cases', 'readwrite');
          const store = tx.objectStore('cases');
          const req = store.openCursor();
          req.onsuccess = () => {
            const cursor = req.result!;
            cursor.update({
              ...cursor.value,
              revision: cursor.value.revision + 1,
            });
          };
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = () => {
            db.close();
            reject(tx.error);
          };
        };
      }),
  );
  await page.evaluate(() => window.dispatchEvent(new Event('release-pack')));
  await expect(
    page.getByText('The case changed. Review your selection and try again.'),
  ).toBeVisible();
  expect(downloads).toEqual([]);

  await select();
  const [item] = await Promise.all([
    page.waitForEvent('download'),
    download.click(),
  ]);
  const path = testInfo.outputPath('goldenhour-evidence.zip');
  await item.saveAs(path);
  expect(await item.failure()).toBeNull();
  expect(downloads).toEqual(['goldenhour-evidence.zip']);
  const result = spawnSync(
    process.execPath,
    ['scripts/verify-pack.mjs', path],
    { encoding: 'utf8' },
  );
  expect(result.status, result.stderr).toBe(0);
  const files = unzipSync(readFileSync(path));
  const manifest = JSON.parse(strFromU8(files['manifest.json']));
  const originals = manifest.entries.filter(
    (row: { role: string }) => row.role === 'original',
  );
  const image = originals.find(
    (row: { type: string }) => row.type === 'image/png',
  );
  const text = originals.find((row: { type: string }) =>
    row.type.startsWith('text/'),
  );
  expect(originals).toHaveLength(2);
  expect(image.sha256).toBe(hash(readFileSync(fixture)));
  expect(hash(files[image.path])).toBe(
    stored.find((row) => row.kind === 'image')?.sha256,
  );
  expect(strFromU8(files[text.path])).toBe(synthetic.pasted);
  expect(hash(files[text.path])).toBe(
    stored.find((row) => row.sha256 === text.sha256)?.sha256,
  );

  const extracted = JSON.parse(strFromU8(files['extracted-fields.json']));
  const fields = extracted.originals.flatMap(
    (row: { fields: unknown[] }) => row.fields,
  );
  expect(
    fields.filter((field: { status: string }) => field.status === 'confirmed'),
  ).toEqual([
    expect.objectContaining({
      kind: 'review.reference',
      value: synthetic.corrected,
      sourceSpan: null,
    }),
  ]);
  expect(fields).toContainEqual(
    expect.objectContaining({
      kind: 'review.amount',
      status: 'needs-confirmation',
      sourceSpan: expect.objectContaining({ kind: 'image' }),
    }),
  );
  for (const bytes of Object.values(files)) {
    const contents = strFromU8(bytes);
    for (const excluded of [
      synthetic.name,
      synthetic.mobile,
      synthetic.address,
      synthetic.excluded,
    ])
      expect(contents).not.toContain(excluded);
  }
  expect(requests).toEqual([]);
});
