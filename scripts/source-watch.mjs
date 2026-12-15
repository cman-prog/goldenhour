import { readdir, readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import console from 'node:console';
import process from 'node:process';
import { URL } from 'node:url';
import { chromium } from '@playwright/test';

const rulesDir = new URL('../data/rules/', import.meta.url);
const inventoryFile = new URL('../data/sources.json', import.meta.url);
const timeout = 20_000;

export async function buildInventory() {
  const files = (await readdir(rulesDir))
    .filter((file) => file.endsWith('.json'))
    .sort();
  const entries = [];
  for (const file of files) {
    const rules = JSON.parse(await readFile(new URL(file, rulesDir), 'utf8'));
    for (const { id, status, source_url, source_excerpt } of rules) {
      if (status === 'verified')
        entries.push({ ruleId: id, source_url, source_excerpt });
    }
  }
  return entries.sort(
    (a, b) =>
      a.source_url.localeCompare(b.source_url) ||
      a.ruleId.localeCompare(b.ruleId),
  );
}

function normalized(text) {
  return text.replace(/[\s\u200b]+/gu, '').replace(/['"‘’‚‛“”„‟«»‹›]/gu, "'");
}

const canonicalHost = (url) =>
  new URL(url).hostname.toLowerCase().replace(/^www\./, '');

function validateInventory(entries) {
  if (!Array.isArray(entries) || !entries.length)
    throw new Error('Expected a nonempty sources inventory');
  const ids = new Set();
  for (const row of entries) {
    const url = new URL(row.source_url);
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.port ||
      !/^GH-[a-z0-9-]+$/i.test(row.ruleId) ||
      ids.has(row.ruleId) ||
      typeof row.source_excerpt !== 'string' ||
      !normalized(row.source_excerpt)
    )
      throw new Error('Invalid or duplicate source entry');
    ids.add(row.ruleId);
  }
}

function blockedContent(title, text) {
  const errors =
    /^(?:access denied|request (?:blocked|rejected)|the requested url was (?:rejected|not found)|forbidden|unauthorized|page not found|404 not found|not found|service unavailable|internal server error|attention required|just a moment|security check|verify (?:that )?you are human)\b/i;
  if (
    errors.test(title.trim()) ||
    errors.test(text.trim()) ||
    /^(?:please )?(?:enable javascript|loading|redirecting)[.!…\s]*$/i.test(
      text.trim(),
    )
  )
    return 'Access, error or loading page';
  return null;
}

export async function checkSources(entries, loadPage) {
  validateInventory(entries);
  const groups = new Map();
  for (const row of entries) {
    const list = groups.get(row.source_url) ?? [];
    list.push(row);
    groups.set(row.source_url, list);
  }

  const sources = [];
  for (const [url, rows] of groups) {
    const page = await loadPage(url);
    const error =
      page.reason ??
      blockedContent(page.title ?? '', page.visibleText ?? page.text ?? '') ??
      (normalized(page.text ?? '') ? null : 'No readable page text');
    const text = error ? '' : normalized(page.text);
    const excerpts = rows.map(({ ruleId, source_excerpt }) => ({
      ruleId,
      status: error
        ? 'could-not-check'
        : text.includes(normalized(source_excerpt))
          ? 'present'
          : page.incomplete
            ? 'could-not-check'
            : 'changed',
    }));
    const status = excerpts.some((entry) => entry.status === 'could-not-check')
      ? 'could-not-check'
      : excerpts.some((entry) => entry.status === 'changed')
        ? 'changed'
        : 'present';
    sources.push({
      url,
      status,
      ...(status === 'could-not-check'
        ? { reason: error ?? page.incomplete }
        : {}),
      excerpts,
    });
  }
  return sources;
}

export async function renderSource(browser, url) {
  const context = await browser.newContext({
    serviceWorkers: 'block',
    acceptDownloads: false,
  });
  try {
    const onSourceHost = (target) => {
      const parsed = new URL(target);
      return (
        parsed.protocol === 'https:' &&
        !parsed.port &&
        !parsed.username &&
        !parsed.password &&
        canonicalHost(parsed) === canonicalHost(url)
      );
    };
    let incomplete;
    const isPageData = (request) =>
      onSourceHost(request.url()) &&
      ['xhr', 'fetch'].includes(request.resourceType());
    await context.route('**/*', (route) => {
      const request = route.request();
      // The NPCI page makes a POST to read its public form configuration.
      // Leave form submission and all other non-read requests blocked.
      const pageRead =
        canonicalHost(url) === 'npci.org.in' &&
        new URL(url).pathname === '/complaint-register' &&
        new URL(request.url()).pathname === '/api/read-encryption-key' &&
        request.method() === 'POST' &&
        request.resourceType() === 'xhr';
      if (
        onSourceHost(request.url()) &&
        (['GET', 'HEAD'].includes(request.method()) || pageRead)
      )
        return route.continue();
      if (isPageData(request))
        incomplete ??=
          'Read-only renderer blocked ' +
          request.method() +
          ' ' +
          new URL(request.url()).pathname;
      return route.abort('blockedbyclient');
    });
    const page = await context.newPage();
    page.on('response', (reply) => {
      if (isPageData(reply.request()) && reply.status() >= 400)
        incomplete ??=
          'An official page-data request returned HTTP ' + reply.status();
    });
    page.on('requestfailed', (request) => {
      const code = request.failure()?.errorText;
      if (isPageData(request) && code !== 'net::ERR_ABORTED')
        incomplete ??= 'An official page-data request failed';
    });
    let response;
    try {
      response = await page.goto(url, {
        waitUntil: 'domcontentloaded',
        timeout,
      });
    } catch (error) {
      const code = error.message.match(/net::(ERR_[A-Z0-9_]+)/)?.[1];
      return {
        reason:
          error.name === 'TimeoutError'
            ? 'Navigation timed out'
            : (code ?? 'Navigation failed'),
      };
    }
    if (!response) return { reason: 'No HTTP response' };
    if (!response.ok()) return { reason: 'HTTP ' + response.status() };
    if (
      !/^(text\/html|application\/xhtml\+xml|text\/plain)\b/i.test(
        response.headers()['content-type'] ?? '',
      )
    )
      return { reason: 'Response is not a readable web page' };

    try {
      // Wait for client-side rendering before declaring an excerpt absent.
      await page.waitForLoadState('networkidle', { timeout });
      const { finalUrl, ...text } = await page.locator(':root').evaluate(
        (html) => {
          const document = html.ownerDocument;
          // Include authored accordion content while excluding scripts and templates.
          const body = document.body;
          const copy = body?.cloneNode(true);
          copy
            ?.querySelectorAll('script, style, template, noscript')
            .forEach((element) => element.remove());
          return {
            finalUrl: document.URL,
            title: document.title,
            visibleText: body?.innerText ?? '',
            text: copy?.textContent ?? '',
          };
        },
        undefined,
        { timeout },
      );
      return onSourceHost(finalUrl)
        ? { ...text, incomplete }
        : { reason: 'Redirect left the official source host' };
    } catch (error) {
      return {
        reason:
          error.name === 'TimeoutError'
            ? 'Timed out waiting for rendered text'
            : 'Could not read rendered text',
      };
    }
  } finally {
    await context.close();
  }
}

async function main(args) {
  const inventory = await buildInventory();
  const expected = JSON.stringify(inventory, null, 2) + '\n';
  if (args.length === 1 && args[0] === '--write-inventory') {
    await writeFile(inventoryFile, expected);
    return;
  }
  let input = inventoryFile;
  let reportFile;
  for (let i = 0; i < args.length; i += 2) {
    const [flag, value] = args.slice(i, i + 2);
    if (!value || value.startsWith('--'))
      throw new Error('Expected a file path after ' + flag);
    if (flag === '--sources') input = value;
    else if (flag === '--report') reportFile = value;
    else throw new Error('Unknown argument: ' + flag);
  }
  const raw = await readFile(input, 'utf8');
  if (input === inventoryFile && raw !== expected)
    throw new Error(
      'data/sources.json is stale. Regenerate with --write-inventory and review the diff.',
    );
  const entries = JSON.parse(raw);
  validateInventory(entries);
  const browser = await chromium.launch();
  try {
    const sources = await checkSources(entries, (url) =>
      renderSource(browser, url),
    );
    const report = { checkedAt: new Date().toISOString(), sources };
    if (reportFile)
      await writeFile(reportFile, JSON.stringify(report, null, 2) + '\n');
    for (const source of sources) {
      const details = source.excerpts
        .map(({ ruleId, status }) => ruleId + ' ' + status)
        .join(', ');
      console.log(
        source.status +
          '\t' +
          source.url +
          '\t' +
          details +
          (source.reason ? '\t' + source.reason : ''),
      );
    }
  } finally {
    await browser.close();
  }
}

if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  try {
    await main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
