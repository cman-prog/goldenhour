import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sample from '../evals/demo/sample-receipt.json' with { type: 'json' };

test.use({ viewport: { width: 360, height: 640 }, hasTouch: true });

const screenshot = fileURLToPath(
  new URL('./fixtures/synthetic-receipt.png', import.meta.url),
);
const stores = ['cases', 'originals', 'readings', 'decisions'];
const empty = { cases: [], originals: [], readings: [], decisions: [] };
const name = 'Synthetic Indigo Juniper';
const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });
const confirm = (page: Page) => button(page, 'Delete this case');
const saved = (page: Page) => button(page, 'Saved evidence');
const home = (page: Page) => button(page, 'Back to Call-Ready');
const noEvidence = (page: Page) =>
  page.getByText('No evidence added yet.', { exact: true });

async function records(page: Page) {
  return page.evaluate(async (names) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open('goldenhour-cases');
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    try {
      const tx = db.transaction(names, 'readonly');
      const rows = await Promise.all(
        names.map(
          (store) =>
            new Promise<Record<string, unknown>[]>((resolve, reject) => {
              const read = tx.objectStore(store).getAll();
              read.onsuccess = () => resolve(read.result);
              read.onerror = () => reject(read.error);
            }),
        ),
      );
      // Compare every original byte as well as the metadata, readings and decisions.
      for (const row of rows[1]) {
        const blob = row.blob as Blob;
        row.blob = {
          type: blob.type,
          bytes: Array.from(new Uint8Array(await blob.arrayBuffer())),
        };
      }
      return Object.fromEntries(names.map((key, index) => [key, rows[index]]));
    } finally {
      db.close();
    }
  }, stores);
}

async function addSample(page: Page) {
  await button(page, 'Try with a sample receipt').click();
  await expect(
    page.getByRole('textbox', { name: 'Paste the relevant text' }),
  ).toHaveValue(sample.input);
  await button(page, 'Use pasted text').click();
  const reference = page.getByRole('article', {
    name: 'Transaction reference',
  });
  await expect(reference).toContainText('000004218637');
  await button(page, 'Confirm Transaction reference').click();
  await expect(reference.getByText('Confirmed', { exact: true })).toBeVisible();
  await home(page).click();
}

async function openRemoval(page: Page) {
  await saved(page).click();
  const action = button(page, 'Delete saved case');
  await expect(action).toBeVisible({ timeout: 2500 });
  await expect(action).not.toHaveClass(/primary/);
  const box = await action.boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(48);
  expect(box?.width).toBeGreaterThanOrEqual(48);
  await action.tap();
  const dialog = page.getByRole('dialog', { name: 'Delete saved case?' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Case created');
  const stored = await records(page);
  const newest = stored.cases.sort((a, b) =>
    String(b.createdAt).localeCompare(String(a.createdAt)),
  )[0];
  const count = stored.originals.filter(
    (row) => row.caseId === newest.id,
  ).length;
  await expect(dialog).toContainText('Saved items: ' + count);
  await expect(dialog.getByRole('link', { name: /^Call / })).toHaveAttribute(
    'href',
    /^tel:\d+$/,
  );
  await expect(dialog).toContainText(
    'Only this case in this browser will be deleted.',
  );
  await expect(dialog).toContainText(
    'Device originals and downloaded ZIPs will remain.',
  );
  await expect(dialog).toContainText('This cannot be undone.');
  await expect(dialog.locator('.primary')).toHaveCount(1);
  await expect(button(page, 'Cancel')).toBeFocused();
}

async function expectEmpty(page: Page) {
  await expect(noEvidence(page)).toBeVisible();
  await expect(page.getByRole('link', { name: /^Call / })).toBeInViewport();
  await expect(saved(page)).toHaveCount(0);
  await expect(page.getByText('000004218637', { exact: true })).toHaveCount(0);
  await expect.poll(() => records(page)).toEqual(empty);
}

test.beforeEach(async ({ page, context }) => {
  test.setTimeout(90000);
  await page.goto('./');
  await expect(page.getByText('Ready to use offline.')).toBeVisible({
    timeout: 45000,
  });
  await expect(noEvidence(page)).toBeVisible();
  await context.setOffline(true);
  await addSample(page);
});

test('PS-01 cancellation preserves every record and restores focus', async ({
  page,
}) => {
  const before = await records(page);
  await openRemoval(page);
  await button(page, 'Cancel').click();
  await expect(button(page, 'Delete saved case')).toBeFocused();
  expect(await records(page)).toEqual(before);
  await button(page, 'Review transaction details').click();
  await expect(page.getByText('Confirmed', { exact: true })).toBeVisible();
});

test('PS-01 offline deletion clears all stores and preparation details, preserving external files', async ({
  page,
  context,
}, info) => {
  const requests: string[] = [];
  context.on('request', (request) => {
    if (/^https?:/.test(request.url())) requests.push(request.url());
  });
  await button(page, 'Prepare for the call').click();
  await button(page, 'Edit Name').click();
  await page.getByRole('textbox', { name: 'Name' }).fill(name);
  await button(page, 'Use this detail').click();
  await expect(page.getByText(name)).toBeVisible();
  await button(page, 'Back').click();
  const original = readFileSync(screenshot);
  await button(page, 'Screenshot').click();
  await page.locator('input[type=file]').setInputFiles(screenshot);
  await expect(
    page
      .getByRole('article', { name: 'Recipient UPI ID' })
      .filter({ hasText: 'tulip.fog@fakebank' }),
  ).toContainText('tulip.fog@fakebank', { timeout: 45000 });
  await home(page).click();
  await saved(page).click();
  await button(page, 'Export evidence pack').click();
  await page.getByRole('checkbox', { name: /Screenshot/ }).check();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    button(page, 'Download ZIP').click(),
  ]);
  const file = info.outputPath('saved.zip');
  await download.saveAs(file);
  const zip = readFileSync(file);
  expect(zip.length).toBeGreaterThan(0);
  await button(page, 'Back to case').click();
  await button(page, 'Report financial fraud').click();
  const before = await records(page);
  expect(stores.map((key) => before[key].length)).toEqual([1, 2, 2, 1]);
  await openRemoval(page);
  await confirm(page).tap();
  await expectEmpty(page);
  await button(page, 'Prepare for the call').click();
  await expect(page.getByText(name)).toHaveCount(0);
  await button(page, 'Back').click();
  expect(requests).toEqual([]);
  await page.reload();
  await expectEmpty(page);
  expect(readFileSync(screenshot)).toEqual(original);
  expect(readFileSync(file)).toEqual(zip);
  await addSample(page);
  expect((await records(page)).cases[0].id).not.toEqual(before.cases[0].id);
});

test('PS-01 an aborted transaction rolls back every store and allows retry', async ({
  page,
}) => {
  const before = await records(page);
  await openRemoval(page);
  // Abort only after the first real delete succeeds inside the transaction.
  await page.evaluate(() => {
    const remove = IDBObjectStore.prototype.delete;
    IDBObjectStore.prototype.delete = function (key) {
      const request = remove.call(this, key);
      if (this.transaction.db.name === 'goldenhour-cases') {
        IDBObjectStore.prototype.delete = remove;
        request.addEventListener('success', () => this.transaction.abort(), {
          once: true,
        });
      }
      return request;
    };
  });
  await confirm(page).click();
  await expect(
    page.getByText('Could not delete this case. Your evidence is still saved.'),
  ).toBeVisible();
  expect(await records(page)).toEqual(before);
  await confirm(page).click();
  await expectEmpty(page);
});

test('PS-01 an older case survives and a repeated action cannot delete it', async ({
  page,
}) => {
  // Simulate a second incident in the existing schema. The UI opens the newest case.
  await page.evaluate(async (names) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open('goldenhour-cases');
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    const tx = db.transaction(names, 'readwrite');
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
      for (const key of names) {
        const store = tx.objectStore(key);
        const read = store.getAll();
        read.onsuccess = () => {
          for (const row of read.result) {
            if (key === 'cases')
              store.add({
                ...row,
                id: 'older',
                createdAt: '2025-01-01T00:00:00Z',
              });
            else
              store.add({
                ...row,
                caseId: 'older',
                id: 'older-' + row.id,
                originalId: 'older-' + (row.originalId ?? row.id),
              });
          }
        };
      }
    });
    db.close();
  }, stores);
  const before = await records(page);
  const older = Object.fromEntries(
    stores.map((key) => [
      key,
      before[key].filter((row) => (row.caseId ?? row.id) === 'older'),
    ]),
  );
  expect(stores.map((key) => older[key].length)).toEqual([1, 1, 1, 1]);
  await openRemoval(page);
  await confirm(page).evaluate((element: HTMLButtonElement) => {
    element.click();
    element.click();
  });
  await expect.poll(() => records(page)).toEqual(older);
  await page.reload();
  await saved(page).click();
  await button(page, 'Review transaction details').click();
  await expect(page.getByText('Confirmed', { exact: true })).toBeVisible();
});

test('PS-01 a newer revision invalidates an open confirmation', async ({
  page,
  context,
}) => {
  const other = await context.newPage();
  await other.goto(page.url());
  await saved(other).click();
  await button(other, 'Review transaction details').click();
  await openRemoval(page);
  await button(other, 'Confirm Amount').click();
  await expect(
    other
      .getByRole('article', { name: 'Amount' })
      .getByText('Confirmed', { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText('This case changed. Review it before deleting.'),
  ).toBeVisible();
  await expect(confirm(page)).toHaveCount(0);
  expect((await records(page)).decisions).toHaveLength(2);
});

for (const kind of ['OCR', 'export'] as const) {
  test(
    'PS-01 deletion in a second tab cancels pending ' + kind,
    async ({ page, context }) => {
      const other = await context.newPage();
      await other.goto(page.url());
      await expect(saved(other)).toBeVisible();
      const downloads: string[] = [];
      page.on('download', (item) => downloads.push(item.suggestedFilename()));
      // Hold only the target job and observe termination before releasing its message.
      await page.evaluate((kind) => {
        const post = Worker.prototype.postMessage;
        const stop = Worker.prototype.terminate;
        const flags = document.documentElement.dataset;
        const held = new WeakSet<Worker>();
        Worker.prototype.terminate = function () {
          if (held.has(this)) flags.terminated = 'yes';
          return stop.call(this);
        };
        Worker.prototype.postMessage = function (message, options) {
          if (
            flags.held ||
            !(kind === 'OCR' ? message?.screenshot : message?.originals)
          )
            return Reflect.apply(post, this, [message, options]);
          held.add(this);
          flags.held = 'yes';
          window.addEventListener(
            'release-held-job',
            () => Reflect.apply(post, this, [message, options]),
            { once: true },
          );
        };
      }, kind);
      if (kind === 'OCR') {
        await button(page, 'Screenshot').click();
        await page.locator('input[type=file]').setInputFiles(screenshot);
      } else {
        await saved(page).click();
        await button(page, 'Export evidence pack').click();
        await page.getByRole('checkbox', { name: /Pasted text/ }).check();
        await button(page, 'Download ZIP').click();
      }
      await expect(page.locator('html')).toHaveAttribute('data-held', 'yes', {
        timeout: 45000,
      });
      await openRemoval(other);
      await confirm(other).click();
      await expect(page.locator('html')).toHaveAttribute(
        'data-terminated',
        'yes',
      );
      await expectEmpty(other);
      await expectEmpty(page);
      await page.evaluate(() =>
        window.dispatchEvent(new Event('release-held-job')),
      );
      await page.reload();
      await expectEmpty(page);
      expect(downloads).toEqual([]);
    },
  );
}

test('PS-01 another tab releases image previews and unsaved edits after deletion', async ({
  page,
  context,
}) => {
  await button(page, 'Screenshot').click();
  await page.locator('input[type=file]').setInputFiles(screenshot);
  const image = page.locator('.source-image img').first();
  await expect(image).toBeVisible({ timeout: 45000 });
  const url = await image.getAttribute('src');
  expect(url).toMatch(/^blob:/);
  const reference = page
    .locator('.evidence-card')
    .filter({
      has: page.getByRole('heading', { name: 'Screenshot' }),
    })
    .getByRole('article', { name: 'Transaction reference' });
  await reference
    .getByRole('button', { name: 'Edit Transaction reference' })
    .click();
  await reference.getByRole('textbox').fill('Synthetic unsaved edit');
  const other = await context.newPage();
  await other.goto(page.url());
  await openRemoval(other);
  await confirm(other).click();
  await expectEmpty(page);
  await expect(page.locator('.evidence-card')).toHaveCount(0);
  await expect(page.getByRole('textbox')).toHaveCount(0);
  // An old preview cannot be opened using its former object URL.
  await expect
    .poll(() =>
      page.evaluate(async (src) => {
        try {
          await fetch(src!);
          return 'readable';
        } catch {
          return 'revoked';
        }
      }, url),
    )
    .toBe('revoked');
});
