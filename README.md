# GoldenHour

[Open GoldenHour](https://cman-prog.github.io/goldenhour/)

See the [Evidence Pack](docs/evidence/EVIDENCE_PACK.md) for the build history, test results and limitations.

GoldenHour is a local-first web app for people in India dealing with suspected online financial fraud. It helps them reach an official reporting channel, organise payment evidence, and review what the app extracted.

![GoldenHour home screen with the call action, case progress and evidence options](docs/evidence/screenshots/ux-home-after-1280.png)

## Why it exists

India's National Cyber Crime Reporting Portal lists **1930** as the financial cyber fraud helpline. I4C lists the portal as another reporting channel and advises callers to have personal and transaction details at hand. The portal FAQ advises keeping evidence such as bank statements and transfer receipts. The [verified claim ledger](docs/research/claim-ledger.md#first-hour-reporting-bank-disputes-and-follow-up) records the sources for these statements (GH-01, GH-06, GH-17 and GH-25b). It does not verify a national fraud-volume or loss estimate.

## What you can do

- **Call-Ready.** Reach the reporting dialler from launch, or open the preparation view to gather details for the call.
- **Evidence intake.** Save a screenshot or paste text. Review the extracted details and confirm or correct each value separately.
- **Evidence pack.** Select saved evidence and download a tamper-evident ZIP with the original bytes, review states, timeline and SHA-256 checksums. Use the [format guide](docs/evidence-pack-format.md) to verify an archive.
- **Sample receipt.** Choose **Try with a sample receipt** to load fictional text into intake. You choose whether to save it to the case.

GoldenHour does not submit complaints, contact banks on your behalf, or track the result of a report.

## Privacy and offline use

Open the app online once and wait for **Ready to use offline**. Once installed, the app shell and screenshot reading use cached public assets. Case evidence and confirmations stay in IndexedDB in the current browser profile. The app has no account, analytics or evidence-upload endpoint. Call preparation details entered separately stay in session memory and are excluded from export.

People with access to the browser profile or another trusted page on the same origin can access saved evidence until you delete it.

To remove the current case, choose **Saved evidence → Delete saved case**. Check the case creation date and item count, then choose **Delete this case**. This permanently removes GoldenHour’s saved copies, readings and decisions for that case. The app clears its previews and call preparation details in open tabs. Device originals, clipboard contents and downloaded ZIPs remain separate.

A downloaded ZIP is readable by anyone who has a copy. The host can see ordinary requests for app assets. Calls and links to official services are explicit handoffs.

## How it was built

[AGENTS.md](AGENTS.md) defines the project rules. The [session log](docs/evidence/LOG.md) records Codex work and verification results. The [integrity script](scripts/check-log-integrity.mjs) checked the log’s commit references against Git history and accepted one [documented exception](docs/evidence/integrity-exceptions.md). This check cannot detect omitted sessions. The [Evidence Pack](docs/evidence/EVIDENCE_PACK.md) connects the sessions to their commits and verification results.

## Run and test locally

Use Node.js 26. Run `npm ci` followed by `npm run dev` to open the development app. Test offline behaviour against the production build.

```sh
npm ci
npx playwright install chromium
npm run build
npm run lint
npm run typecheck
npm run verify-rules
npm test
npm run test:eval
npm run test:e2e
```

CI uses `npx playwright install --with-deps chromium` on Linux. Set `GOLDENHOUR_BASE_PATH=/goldenhour/` for both build and Playwright to check the Pages-style path locally. To run the held-out fixtures separately, use `npm run test:eval -- evals/holdout`.

## Limitations

The extraction evaluation used 20 synthetic cases. Codex reported writing them without reading the parser (S-029). The seed and held-out sets were used to tune the parser. OCR accuracy on real screenshots remains unmeasured.

| Field | Tuning half (10 cases) | Reserve half (10 cases) |
| --- | ---: | ---: |
| UTR | 4/10 | 4/10 |
| Amount | 9/10 | 1/10 |
| Timestamp | 4/10 | 3/10 |
| Recipient UPI | 6/10 | 7/10 |
| Account | 9/10 | 8/10 |
| IFSC | 9/10 | 8/10 |
| Phones | 9/10 | 10/10 |
| URLs | 10/10 | 10/10 |

These are exact matches. The reserve scores come from the original run of all 20 cases before the split. Their labels use mixed notation, so format-only differences count as failures. Cases expecting null or empty values inflate the account, IFSC, phone and URL scores.

Every critical field needs your confirmation. If the parser misses a field, you need to enter it manually.

- Prevention mode, complaint drafts and the follow-up tracker were scoped out of this release.
- Hindi and Kannada machine drafts have not been reviewed by a human. Safety-critical strings awaiting fluent review use their English fallback.
- 44 bundled rules are unverified. The app withholds unverified values. Some bank-specific steps and reporting details are therefore unavailable.
- ZIP verification checks consistency with the supplied checksums. A person who replaces the content and checksums together can create another consistent archive.

## Known limitations

Eight audit findings remain open. The table lists the medium and low severity follow-up work.

| ID | Severity | Limitation and reason for deferral |
| --- | --- | --- |
| PS-03 | Medium | A failed screenshot reading can still leave a saved original. The error message needs separate handling for failed saving and failed reading. |
| PS-04 | Low | The browser retains the screenshot filename. Removing metadata requires preserving the original bytes and considering existing records. |
| PS-05 | Medium | Bank and portal cards omit verification dates and pending-review labels. Each card needs checks for the different rule states. |
| PS-06 | Medium | The automated prohibited-guidance suite is missing. The manual scan covers limited wording. A reliable check needs multilingual examples and review. |
| PS-07 | Medium | The audit found four moderate dependency findings in development tooling. Upgrades require build and offline compatibility tests. |
| PS-08 | Medium | Pages limits framing protection and shares an origin across projects. Moving hosts requires a plan for existing local cases. |
| PS-09 | Low | Reloading clears preparation fields and clipboard copies may persist. The notice needs revision and language review. |
| PS-10 | Medium | Setup downloads public assets after the browser load event. Separating installation from case use requires agreement on the measurement boundary and worker-aware tests. |

The PS-02 warning uses the device clock and the installed rules. An offline copy cannot learn of a withdrawal until it receives an updated release. Testing a full service-worker transition between two releases remains outside the one-day fix.

See the [privacy and safety audit](docs/audit/privacy-safety-audit.md) for evidence and proposed checks.

## Credits

The screenshot reader uses [Tesseract.js](https://github.com/naptha/tesseract.js) and the [Tesseract fast language models](https://github.com/tesseract-ocr/tessdata_fast). The bundled models include their [Apache 2.0 licence](public/ocr/LICENSE).

See the [project evidence](docs/evidence/) for session records and verification artifacts.
