import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

test.use({ viewport: { width: 360, height: 640 }, hasTouch: true });

test('one tap to dial and offline screenshot review with persistence', async ({
  page,
  context,
  browser,
}) => {
  test.setTimeout(90_000);
  // Install public assets before launching the case flow.
  await page.goto('/prepare.html');
  await page
    .getByRole('button', { name: 'Prepare offline screenshot reading' })
    .click();
  await expect(
    page.getByText('Screenshot reading is ready offline.'),
  ).toBeVisible({ timeout: 45000 });
  await page.goto('/');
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

  await page.getByRole('button', { name: 'Add evidence' }).click();
  await expect(
    page.getByRole('radio', { name: 'Screenshot', exact: true }),
  ).toBeInViewport();
  await expect(
    page.getByRole('radio', { name: 'Pasted text', exact: true }),
  ).toBeInViewport();
  const png = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1100;
    canvas.height = 320;
    const image = canvas.getContext('2d')!;
    image.fillStyle = 'white';
    image.fillRect(0, 0, canvas.width, canvas.height);
    image.fillStyle = 'black';
    image.font = '32px monospace';
    [
      'UPI payment complete',
      'UTR: 863297415026',
      'Amount paid: INR 720.50',
      'Recipient UPI ID: tulip.fog@fakebank',
      'Paid at: 09 Dec 2026 12:08:00 IST',
    ].forEach((line, index) => image.fillText(line, 24, 48 + index * 48));
    return canvas.toDataURL('image/png').split(',')[1];
  });
  await page.locator('input[type=file]').setInputFiles({
    name: 'synthetic-receipt.png',
    mimeType: 'image/png',
    buffer: Buffer.from(png, 'base64'),
  });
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
    await blocked.goto('/');
    await expect(
      blocked.getByRole('link', { name: 'Call ' + number }),
    ).toBeInViewport();
    await blocked.getByRole('button', { name: 'Add evidence' }).click();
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
