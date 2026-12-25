import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

test.use({ viewport: { width: 360, height: 640 }, hasTouch: true });

test('one tap to dial and offline screenshot review with persistence', async ({
  page,
  context,
  browser,
}) => {
  test.setTimeout(90_000);
  // Install public assets before launching the case flow.
  await page.goto('prepare.html');
  await page
    .getByRole('button', { name: 'Prepare offline screenshot reading' })
    .click();
  await expect(
    page.getByText('Screenshot reading is ready offline.'),
  ).toBeVisible({ timeout: 45000 });
  await page.goto('./');
  await page.waitForLoadState('load');
  const requests: string[] = [];
  context.on('request', (request) => {
    if (/^https?:/.test(request.url())) requests.push(request.url());
  });
  await context.setOffline(true);

  const rules: {
    id: string;
    status: string;
    value: { kind: string; number: string };
  }[] = JSON.parse(
    readFileSync(
      new URL('../data/rules/reporting.json', import.meta.url),
      'utf8',
    ),
  );
  const rule = rules.find((item) => item.id === 'GH-01');
  if (rule?.status !== 'verified' || rule.value?.kind !== 'phone')
    throw new Error('Dial rule unavailable in test');
  const number = rule.value.number;
  const dial = page.getByRole('link', { name: 'Call ' + number });
  await expect(dial).toBeInViewport();
  await expect(dial).toHaveAttribute('href', 'tel:' + number);
  // Capture the single activation without involving the host machine's phone app.
  await page.evaluate(() => {
    document.addEventListener(
      'click',
      (event) => {
        const link = (event.target as Element).closest('a[href^="tel:"]');
        if (link) {
          event.preventDefault();
          document.documentElement.dataset.testDial =
            link.getAttribute('href') ?? '';
        }
      },
      { once: true },
    );
  });
  const failedCall = page.getByRole('button', { name: 'Call did not connect' });
  await expect(failedCall).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Language', exact: true }),
  ).toBeInViewport();
  await expect(page.locator('.primary')).toHaveCount(1);
  await dial.tap();
  await expect(failedCall).toBeVisible();
  await failedCall.click();
  await expect(
    page.getByRole('heading', { name: 'Reporting options' }),
  ).toBeVisible();
  await expect(
    page.getByText('The portal needs internet access.'),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(dial).toBeInViewport();

  await expect(page.locator('html')).toHaveAttribute(
    'data-test-dial',
    'tel:' + number,
  );

  await page.getByRole('button', { name: 'Prepare for the call' }).click();
  await expect(
    page.getByRole('heading', { name: 'Details usually needed' }),
  ).toBeVisible();
  for (const name of [
    'Name',
    'Mobile number',
    'Address',
    'Transaction details',
  ]) {
    await expect(
      page.getByRole('heading', { name, exact: true }),
    ).toBeVisible();
  }
  await page.getByRole('button', { name: 'Edit Name', exact: true }).click();
  await page
    .getByRole('textbox', { name: 'Name' })
    .fill('Synthetic Violet Kite');
  await page.getByRole('button', { name: 'Use this detail' }).click();
  await expect(page.getByText('Synthetic Violet Kite')).toBeVisible();
  await page.getByRole('button', { name: 'Back', exact: true }).click();

  await page.getByRole('button', { name: 'Screenshot', exact: true }).click();
  await expect(
    page.getByRole('radio', { name: 'Screenshot', exact: true }),
  ).toBeInViewport();
  await expect(
    page.getByRole('radio', { name: 'Pasted text', exact: true }),
  ).toBeInViewport();
  await page.locator('input[type=file]').setInputFiles(
    fileURLToPath(new URL('./fixtures/synthetic-receipt.png', import.meta.url)),
  );
  await expect(
    page.getByRole('heading', { name: 'Review evidence' }),
  ).toBeVisible({ timeout: 45000 });
  const row = (name: string) =>
    page.getByRole('article', { name, exact: true });
  const reference = row('Transaction reference');
  const amount = row('Amount');
  const unconfirmed = 'Needs confirmation';
  await expect(
    page.getByText('0 of 4 confirmed', { exact: true }),
  ).toBeVisible();
  for (const name of [
    'Transaction reference',
    'Amount',
    'Transaction date and time',
    'Recipient UPI ID',
  ]) {
    await expect(
      row(name).getByText(unconfirmed, { exact: true }),
    ).toBeVisible();
  }
  await expect(page.getByText('Confirmed', { exact: true })).toHaveCount(0);
  await expect(
    reference.getByRole('img', { name: 'View original' }),
  ).toBeVisible();
  await reference
    .getByRole('button', { name: 'Edit Transaction reference' })
    .click();
  await reference
    .getByRole('textbox', { name: 'Edit Transaction reference' })
    .fill('863297415027');
  await expect(reference.getByText(unconfirmed, { exact: true })).toBeVisible();
  await page.evaluate(() => {
    const add = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = function (...args) {
      if (this.name === 'decisions') {
        IDBObjectStore.prototype.add = add;
        throw new DOMException('Synthetic save failure', 'QuotaExceededError');
      }
      return add.apply(this, args);
    };
  });
  await reference
    .getByRole('button', { name: 'Confirm Transaction reference' })
    .click();
  await expect(
    page.getByText('Your changes are not saved.', { exact: true }),
  ).toBeVisible();
  await expect(reference.getByText(unconfirmed, { exact: true })).toBeVisible();
  await expect(
    reference.getByRole('textbox', { name: 'Edit Transaction reference' }),
  ).toHaveValue('863297415027');
  await reference
    .getByRole('button', { name: 'Confirm Transaction reference' })
    .click();
  await expect(reference.getByText('Confirmed', { exact: true })).toBeVisible();
  await expect(
    reference.getByText('863297415027', { exact: true }),
  ).toBeVisible();
  await expect(amount.getByText(unconfirmed, { exact: true })).toBeVisible();
  await expect(
    page.getByText('1 of 4 confirmed', { exact: true }),
  ).toBeVisible();
  await expect(page.locator('.primary')).toHaveAccessibleName(
    'Back to Call-Ready',
  );
  await page.getByRole('button', { name: 'Back to Call-Ready' }).click();
  await expect(dial).toBeVisible();

  expect(requests, 'requests during the offline case flow').toEqual([]);
  // A reload starts a new preparation session while keeping the saved confirmation.
  await page.reload();
  requests.length = 0;
  await page.getByRole('button', { name: 'Prepare for the call' }).click();
  await expect(page.getByText('863297415027', { exact: true })).toBeVisible();
  await expect(page.getByText('Synthetic Violet Kite')).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Copy Transaction reference' }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Copy Amount' })).toHaveCount(
    0,
  );
  await expect(page.locator('.primary')).toHaveCount(1);
  await page
    .getByRole('button', { name: 'Review transaction details' })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Amount', exact: true }),
  ).toBeVisible();
  await expect(reference.getByText('Confirmed', { exact: true })).toBeVisible();
  await expect(amount.getByText(unconfirmed, { exact: true })).toBeVisible();
  await expect(
    amount.getByRole('img', { name: 'View original' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Back to case' }).click();
  await page.getByRole('button', { name: 'Add evidence' }).click();
  await page.getByRole('radio', { name: 'Pasted text', exact: true }).check();
  await page
    .getByRole('textbox', { name: 'Paste the relevant text' })
    .fill('UTR: 619348172504');
  await page.getByRole('button', { name: 'Use pasted text' }).click();
  const pasted = page
    .locator('.evidence-card')
    .filter({ has: page.getByRole('heading', { name: 'Pasted text' }) });
  const pastedReference = pasted.getByRole('article', {
    name: 'Transaction reference',
  });
  await expect(pastedReference.locator('mark')).toHaveText('619348172504');
  await expect(
    pastedReference.getByText(unconfirmed, { exact: true }),
  ).toBeVisible();
  expect(requests, 'requests after the offline reload').toEqual([]);

  const noStorage = await browser.newContext({
    baseURL: page.url(),
    viewport: { width: 360, height: 640 },
  });
  try {
    await noStorage.addInitScript(() => {
      Object.defineProperty(window, 'indexedDB', { value: undefined });
    });
    const blocked = await noStorage.newPage();
    await blocked.goto('./');
    await expect(
      blocked.getByRole('link', { name: 'Call ' + number }),
    ).toBeInViewport();
    await blocked
      .getByRole('button', { name: 'Screenshot', exact: true })
      .click();
    await expect(
      blocked.getByText('Case storage is unavailable.'),
    ).toBeVisible();
    await blocked
      .getByRole('button', { name: 'Report financial fraud' })
      .click();
    await expect(
      blocked.getByRole('link', { name: 'Call ' + number }),
    ).toHaveAttribute('href', 'tel:' + number);
  } finally {
    await noStorage.close();
  }
});

test('switching to paste from home clears a failed screenshot retry', async ({ page }) => {
  await page.addInitScript(() => {
    const add = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = function (...args) {
      if (this.name === 'originals') {
        throw new DOMException('Synthetic save failure', 'QuotaExceededError');
      }
      return add.apply(this, args);
    };
  });
  await page.goto('./');
  await expect(page.getByText('No evidence added yet.')).toBeVisible();
  await page.getByRole('button', { name: 'Screenshot', exact: true }).click();
  await page.locator('input[type=file]').setInputFiles(
    fileURLToPath(new URL('./fixtures/synthetic-receipt.png', import.meta.url)),
  );
  await expect(page.getByText('Could not save this evidence.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();

  await page.getByRole('button', { name: 'Report financial fraud' }).click();
  await page.getByRole('button', { name: 'Pasted text', exact: true }).click();
  await expect(page.getByRole('radio', { name: 'Pasted text' })).toBeChecked();
  await expect(page.getByRole('button', { name: 'Try again' })).toHaveCount(0);
  await expect(page.getByRole('textbox', { name: 'Paste the relevant text' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Use pasted text' })).toBeVisible();
});

test('home keeps Call available while storage opens and shows empty only when ready', async ({ page, context }) => {
  // An earlier database connection holds the app's version upgrade until closed.
  const blocker = await context.newPage();
  try {
    await blocker.route('**/storage-test', (route) =>
      route.fulfill({ contentType: 'text/html', body: '<title>Storage blocker</title>' }),
    );
    await blocker.goto('storage-test');
    await blocker.evaluate(() => new Promise<void>((resolve, reject) => {
      const request = indexedDB.open('goldenhour-cases', 1);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const connection = request.result;
        window.addEventListener('pagehide', () => connection.close());
        resolve();
      };
    }));

    await page.goto('./');
    const dial = page.getByRole('link', { name: /^Call / });
    await expect(dial).toBeInViewport();
    await expect(dial).toHaveAttribute('href', /^tel:\d+$/);
    await expect(page.getByText('No evidence added yet.')).toHaveCount(0);
    await expect(page.getByRole('status').getByText('Loading saved evidence…')).toBeVisible();
    await blocker.close();

    await expect(page.getByText('No evidence added yet.')).toBeVisible();
    await expect(page.getByText('Loading saved evidence…')).toHaveCount(0);
    await expect(dial).toBeInViewport();
  } finally {
    await blocker.close();
  }
});

test('PS-02 warns about an old cached helpline offline and retains one-tap access', async ({
  page,
  context,
}) => {
  test.setTimeout(90_000);
  const rows = JSON.parse(readFileSync(
    new URL('../data/rules/reporting.json', import.meta.url), 'utf8',
  ));
  const phone = rows.find((row: { id: string }) => row.id === 'GH-01');
  const portal = rows.find((row: { id: string }) => row.id === 'GH-04');
  const warning = page.getByText('Verification is old. Check this number at the official source.', { exact: true });
  const checkWarning = async () => {
    const notice = page.locator('.helpline-warning');
    await expect(warning).toBeVisible();
    await expect(notice).toContainText('Verified on ' + phone.verified_on);
    await expect(notice.getByRole('link', { name: 'Official source' })).toHaveAttribute(
      'href', phone.source_url,
    );
  };
  await page.clock.setFixedTime(new Date(phone.verified_on));
  await page.goto('./');
  await expect(page.getByText('Ready to use offline.')).toBeVisible({ timeout: 60_000 });
  await expect(warning).toHaveCount(0);
  await context.setOffline(true);
  const later = new Date(phone.verified_on);
  later.setUTCFullYear(later.getUTCFullYear() + 3);
  await page.clock.setFixedTime(later);
  await page.reload();
  await checkWarning();
  await expect(page.getByText('Verified on ' + phone.verified_on)).toBeVisible();
  const dial = page.getByRole('link', { name: 'Call ' + phone.value.number });
  await expect(dial).toBeInViewport();
  await expect(dial).toHaveAttribute('href', 'tel:' + phone.value.number);
  await expect(page.getByText('The portal needs internet access.')).toBeVisible();
  await page.getByRole('button', { name: 'Prepare for the call' }).click();
  await checkWarning();
  await context.setOffline(false);
  await expect(page.getByRole('link', { name: 'Open official portal' })).toHaveAttribute(
    'href', portal.value.url,
  );
  await expect(page.locator('.primary')).toHaveCount(1);
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('button', { name: 'Other reporting options' }).click();
  await checkWarning();
  await expect(page.getByRole('link', { name: 'Open official portal' })).toHaveCount(1);
});
