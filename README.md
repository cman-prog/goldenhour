# GoldenHour

GoldenHour is a local-first web app for people in India dealing with suspected online financial fraud. It helps them reach an official reporting channel, organise payment evidence, and review what the app extracted.

## Why it exists

India's National Cyber Crime Reporting Portal lists **1930** as the financial cyber fraud helpline. I4C lists the portal as another reporting channel and advises callers to have personal and transaction details at hand. The portal FAQ advises keeping evidence such as bank statements and transfer receipts. The [verified claim ledger](docs/research/claim-ledger.md#first-hour-reporting-bank-disputes-and-follow-up) records the sources for these statements (GH-01, GH-06, GH-17 and GH-25b). It does not verify a national fraud-volume or loss estimate.

## What you can do

- **Call-Ready.** Reach the reporting dialler from launch, or open the preparation view to gather details for the call.
- **Evidence intake.** Save a screenshot or paste text. Review the extracted details and confirm or correct each value separately.
- **Evidence pack.** Select saved evidence and download a tamper-evident ZIP with the original bytes, review states, timeline and SHA-256 checksums. Use the [format guide](docs/evidence-pack-format.md) to verify an archive.
- **Sample receipt.** Choose **Try with a sample receipt** to load fictional text into intake. You choose whether to save it to the case.

GoldenHour does not submit complaints, contact banks on your behalf, or track the result of a report. Prevention mode, complaint drafts and follow-up tracking are outside the current release.

## Privacy and offline use

Open the app online once and wait for **Ready to use offline**. Once installed, the app shell and screenshot reading use cached public assets. Case evidence and confirmations stay in IndexedDB in the current browser profile. The app has no account, analytics or evidence-upload endpoint. Call preparation details entered separately stay in session memory and are excluded from export.

People with access to the browser profile or another trusted page on the same origin can access local storage. Clearing site data can remove the app's copy. A downloaded ZIP is readable by anyone who has a copy. The host can see ordinary requests for app assets. Calls and links to official services are explicit handoffs.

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

- OCR accuracy has not been measured on real screenshots. The seed eval measures exact matches on synthetic text, including simulated OCR. The held-out cases were used to tune the parser and are no longer an independent measure of generalisation.
- Hindi and Kannada machine drafts have not been reviewed by a human. Safety-critical strings awaiting fluent review use their English fallback.
- 44 bundled rules are unverified. The app withholds unverified values. Some bank-specific steps and reporting details are therefore unavailable.
- ZIP verification checks consistency with the supplied checksums. A person who replaces the content and checksums together can create another consistent archive.

The screenshot reader uses [Tesseract.js](https://github.com/naptha/tesseract.js) and the [Tesseract fast language models](https://github.com/tesseract-ocr/tessdata_fast). The bundled models include their [Apache 2.0 licence](public/ocr/LICENSE).

See the [project evidence](docs/evidence/) for session records and verification artifacts.
