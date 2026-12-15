# Official source watch

The weekly GitHub Actions workflow checks the official URLs and excerpts for verified rules every Monday at 08:47 India time (03:17 UTC). Use **Actions → Watch official rule sources → Run workflow** on the default branch to trigger it manually. The check attaches a JSON report and publishes a single open watch issue when sources need review. Later findings update that issue. The browser job has repository read access. Only the separate issue job can write issues.

## Dry run and inventory

From the repo root, with Node.js 26 and the Playwright browser installed:

```sh
npm ci
npx playwright install chromium
node scripts/source-watch.mjs --report /tmp/goldenhour-source-watch.json
```

The local script only writes a report at the path you request. It renders each URL once in an isolated browser context and compares the rendered document text, including collapsed FAQ answers, for every associated excerpt, ignoring whitespace and quote style.

- **present** means all stored excerpts matched the rendered page.
- **changed** means the page loaded and at least one stored excerpt was missing. This calls for review of the wording, scope and source.
- **could-not-check** means the page could not be read, for example because of a block, timeout, missing page or error screen. Retry it separately before drawing conclusions about the source.

See the [recorded dry run](evidence/source-watch-dry-run.md) for the per-source results and the deliberate break.

After a human-reviewed rule update, regenerate the inventory with `node scripts/source-watch.mjs --write-inventory` and review the diff in `data/sources.json`. The watcher fails on a stale default inventory. It never writes rules or updates `verified_on`.

## Draft a rule update locally

After reading the issue, open the official source to review the reported change or diagnose the failed check. With the Codex CLI available and signed in, run:

```sh
scripts/propose-rule-update.sh GH-01
```

The wrapper runs `codex exec -m gpt-6.2-sol` in read-only mode with instructions to apply `$source-verifier` to the named rule. It asks for a proposed diff and supporting evidence in the response. If the CLI cannot fetch the primary page, supply the fetched evidence for review. An unreachable URL does not establish a change or a new verification date. Check the excerpt against the primary page and confirm scope before applying the draft. Run `npm run verify-rules`, regenerate the inventory, and submit changes for human review. Nothing is merged without human review.

[Workflow permissions](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#permissions)
