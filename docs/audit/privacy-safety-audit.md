# GoldenHour privacy and safety audit

25 December 2026 · P29 · `stage/review/audit` · commit `5e43cec979d4308dc9b101504c2840833e921b74`

**Original audit findings.** A person using a shared browser can leave behind a readable receipt even when screenshot reading fails. A cached installation can keep offering an old dial target indefinitely. Both production builds kept the tested case data off the network during intake, review and export.

## Findings and proposed verification

The evidence in sections 1–10 describes the original audit build. P29-fix closed the PS-02 age warning. The case deletion follow-up closed PS-01. Eight findings remain open. One day means an estimate for implementation and a focused regression test by one developer. Severity reflects potential harm in this flow. No critical finding was observed.

| ID | Severity | Finding and evidence | Proposed fix and verification | One day? | Status |
| --- | --- | --- | --- | --- | --- |
| PS-01 | high | A later user of the browser profile can reopen evidence. No case deletion control exists. Two originals survived reload in §2. ADR 002 line 11 requires scoped removal. | Offer explicit, confirmed removal of the app’s copy. Invalidate pending writes, OCR and exports, clear transient state, delete all four stores’ case rows atomically and refresh other tabs. Test reload, a second tab and in-flight jobs. Preserve device originals and explain separate downloads. | No, cross-tab and race tests need longer. | Closed. See [PS-01 verification](#ps-01-verification). |
| PS-02 | high | A cached helpline remains actionable without an age warning. See the 2030 offline replay in §7. | Set a reviewed freshness policy. Show the last check and a distinct stale warning with official alternatives when overdue. Test fresh, stale, expired and withdrawn bundles offline and after update. | Yes for a warning once policy is agreed. Full release rollover needs longer. | Closed for age warning. Both regressions failed before and passed after. See [PS-02 verification](#ps-02-verification). |
| PS-03 | medium | The OCR failure message leaves the save outcome unclear. A failed import left one original and zero readings (§2). | Say when the original was saved even though reading failed. Offer access to the saved item. Exercise bad input, cancellation and failed storage separately. | Yes | Open |
| PS-04 | low | A screenshot’s source filename persists with the image (§2). Names can reveal personal details. | Store an equivalent plain Blob for new imports. Verify unchanged bytes and MIME type, absent filename and working export. Assess old records separately. | Yes for new imports | Open |
| PS-05 | medium | The home guidance cards omit verification dates and pending-review flags (§7). | Render provenance beside each verified instruction, including a pending-review label when applicable. Exercise pending, source-only and withdrawn rows. | Yes | Open |
| PS-06 | medium | The project lacks the automated prohibited-guidance check promised by HR-1 (§8). | Add multilingual positive and negative examples, including paraphrases, across resolved guidance and fallback strings. Ensure quoted evidence stays separate. Prove an unsafe fixture fails CI. | Yes for an initial gate. Fluent review takes longer. | Open |
| PS-07 | medium | Four moderate dependency findings and two unsupported locked versions affect developer or CI tooling (§9). | Update affected build tools and lint dependencies compatibly. Repeat both audits and the full Pages build, offline and export tests. | No. Budget extra time for compatibility checks. | Open |
| PS-08 | medium | The deployment lacks framing protection and shares browser storage with the origin’s other paths (§10). | Use a dedicated origin with header control, deny framing and restrict browser permissions. Verify response headers, independent storage and offline startup. Plan access to existing cases before moving. | No | Open |
| PS-09 | low | The preparation notice omits clipboard exposure and implies details survive until close. A reload cleared them (§6). | Explain that reloading clears these fields and that copied values may remain on the clipboard. Test the copy notice and both language fallbacks. | Yes | Open |
| PS-10 | medium | Initial setup sends public requests after the browser load event. The current smoke test starts measuring later (§1). | Define setup explicitly in HR-3, check all startup destinations and payloads, and assert silence after readiness with workers included. If the browser event is mandatory, redesign installation. | Yes for phase-aware tests. No for redesign. | Open |

## PS-01 verification

On 26 December 2026, I ran `npm run test:e2e -- tests/case-deletion.spec.ts` against the production build at `f0089c5`. All seven initial tests failed because Playwright could not find **Delete saved case**. After the fix at `82cfd5f`, all seven passed. An eighth test checked that an open preview URL became unreadable and unsaved edits disappeared in a second tab. The resulting suite passed 8/8 at 360 × 640 with synthetic evidence. See [the browser tests](../../tests/case-deletion.spec.ts).

- **Scope and consent.** Saved evidence shows a secondary deletion action. The dialog identifies the case by creation date and item count. Cancel receives focus first and restores focus to the action. A newer revision dismisses the confirmation and asks for review.
- **Atomic removal.** [The case store](../../src/case-store.ts) checks the ID and revision inside one IndexedDB transaction. The offline test observed one case, two originals, two readings and one decision before removal. All four stores stayed empty after reload. A forced abort restored the records and original bytes. A repeated confirmation preserved a separate older case.
- **Open tabs.** [The app](../../src/App.tsx) observes committed changes and rechecks storage on return. The tests paused OCR and ZIP workers, deleted the case in another tab, observed worker termination and checked for late writes and downloads. The offline flow kept the dial control available and recorded zero HTTP requests during case handling. The original screenshot and previously downloaded ZIP retained their bytes.
- **Limits.** Shared profiles can still expose evidence while it is saved. Clipboard copies and prior exports remain outside app storage. The tests used current Chromium tabs. A suspended mobile tab and a mixed-version service worker rollout were not tested.

Fresh-clone CI passed on macOS with Node 26.14.0, including 68 unit tests and 16 browser tests. The two new language tests confirmed English fallback for Hindi and Kannada deletion copy pending native review. The original audit observations below describe the earlier build.

## PS-02 verification

**Policy agreed for P29-fix.** Show a reminder when the India calendar date is at least 30 days after GH-01’s verified date. The project chose this interval to flag aging cached guidance while preserving immediate access to the helpline. It carries no official reporting deadline and makes no claim that the number changed. The single product setting is `HELPLINE_REVIEW_INTERVAL_DAYS` in `src/rules/index.ts`. The loader’s withdrawal, correction and expiry checks still take precedence.

Home, call preparation and reporting options show “Verification is old. Check this number at the official source.” with the original date and official source. Call remains available. The verified portal is available online when GH-04 and GH-06 allow it. Offline, the app explains that the portal needs internet. Hindi and Kannada use the safety-critical English fallback pending native review. The app rechecks the date at India midnight and on return to the page without fetching rules.

I copied the two added tests into a local clone at `385ce07` with the original app, built it and repeated the commands below against the changed build.

| Command | Before | After |
| --- | --- | --- |
| `npm test -- tests/app.test.tsx -t PS-02` | Exit 1. Expected the warning at the India midnight boundary. It was missing. | 1 passed. Covers the last fresh instant, first stale instant, pending review, replacement, expiry, withdrawal and English fallback. |
| `npm run test:e2e -- tests/call-ready.spec.ts -g PS-02` | Exit 1. After offline reload, Playwright reported “Expected: visible” and “element(s) not found”. | 1 passed at 360 × 640. Checked fresh launch, cached offline warning, date and source on all three screens, dial target, portal on reconnect and one primary action. |

The component test uses synthetic rule snapshots to exercise updates. The browser test uses the installed production bundle and a simulated future date. The original observations in §7 remain the pre-fix evidence.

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

## 1. Network traffic

I ran `GOLDENHOUR_BASE_PATH=/goldenhour/ npm run build -- --outDir /tmp/gha.c8RJ3H/goldenhour`. Vite 7.3.8 reported `58 modules transformed` and Workbox reported `precache 15 entries (524.77 KiB)`. The following observations use actual runtime requests and cache keys.

I served the build on loopback and opened separate fresh Playwright contexts in Chromium 159.0.8154.6 for `http://127.0.0.1:49731/goldenhour/` and [GitHub Pages](https://cman-prog.github.io/goldenhour/). Both documents returned 200. I recorded context requests before navigation, including service-worker traffic, and compared them with Chromium NetLog request-start and sent-header events. I waited for “Ready to use offline.” plus two seconds, used the sample receipt, confirmed its reference, imported `tests/fixtures/synthetic-receipt.png`, entered synthetic preparation details, selected both originals, downloaded the ZIP, waited two seconds and reloaded. The main runs stayed online through export and reload.

**Complete first-visit inventory for each origin.** Paths are relative to `/goldenhour/`. Each listed path occurred once in its row. All HTTP requests were GETs without query strings or request bodies. The five repeated asset requests were served from cache.

| Phase | Paths | Browser requests | Sent over network |
| --- | --- | ---: | ---: |
| Initial page | `./`, `assets/app-lyT2uw5u.js`, `assets/screenshots-by9CHMJh.js`, `assets/app-BaRveV7p.js`, `assets/parse-DGc3vR5r.js`, `assets/app-Di7Tuw3H.css` | 6 | 6 |
| Worker installation | `sw.js`, `workbox-9c191d2f.js` | 2 | 2 |
| Shell precache | `prepare.html`, `manifest.webmanifest`, `index.html`, `icons/512.png`, `icons/192.png`, `assets/prepare-CrUsDY6b.js`, `assets/extraction-0A3-1WLP.js` | 7 | 7 |
| Shell precache repeats | The four JS files and CSS in the initial page row | 5 | 0 |
| OCR preparation | `assets/worker.min-B9Bty8gg.js`, `assets/tesseract-core-lstm.wasm-C0FQbkn0.js`, `ocr/eng.traineddata.gz`, `ocr/hin.traineddata.gz`, `ocr/kan.traineddata.gz` | 5 | 5 |
| **Total per origin** | | **25** | **20** |

NetLog recorded 20 HTTP/1.1 sent-header events locally and 20 HTTP/2 sent-header events on Pages. The only HTTP hosts were `127.0.0.1:49731` and `cman-prog.github.io`. There were seven local `blob:` requests per case flow and **zero HTTP requests during case handling**. Each warm reload resolved the initial six paths through the worker with zero additional requests on the wire. A second local offline reload did the same. The normal runs had empty console and page-error logs.

Searches of captured request URLs, headers, bodies and NetLog found zero matches for the preparation markers, sample reference, amount and UPI, screenshot amount and UPI, and stored record IDs. All sent paths are public assets. No analytics, external fonts, third-party runtime host, upload or language-model request appeared. The app has no shipped optional LLM adapter. Adapter opt-in and redaction checks were **not run** because that feature is absent.

**HR-3 boundary.** Installation continued after the document load event. This trace observed 19 HTTP(S) requests in that phase, 14 reaching the network. A literal zero after the browser load event fails on first visit. Zero after completed setup passed. Missing OCR files can be fetched again on online startup. Document the readiness boundary in the requirement and test both phases with a context listener. The smoke test starts its quiet period after readiness and network idle. See `src/App.tsx:340–347`, `src/offline.ts:3–29`, `src/extract/screenshots.ts:98–129`, `src/extract/recognize.worker.ts:24–62`, `tests/smoke.spec.ts:8–21`, `tests/first-visit.spec.ts:14–16,65–109` and `docs/adr/007-hosting.md:11–13`.

## 2. Storage, retention and errors

After export I enumerated `indexedDB.databases()`, every store with `getAll()`, Cache Storage, local and session storage, document cookies and the origin-private file system. Both sites produced the following inventory.

| Location | Observed contents |
| --- | --- |
| IndexedDB `goldenhour-cases/cases` | 1 record with ID, creation time and revision |
| `originals` | 2 records with ID, case ID, kind, import time and bytes. Text was 110 bytes and the image 48,428 bytes. |
| `readings` | 2 records keyed by original, with case ID and extraction including values, candidates, confidence and source positions |
| `decisions` | 1 transaction reference decision with IDs, field, value, decision time and revision. Later edits append decisions. |
| Cache Storage | 12 Workbox shell entries (the seven shell paths and five repeats above) and 5 OCR resources in `goldenhour-public-ocr-tessdata-fast-4.1.0`. Workbox revision parameters are cache keys. All 17 local cached response hashes matched the public build byte for byte. |
| Other | Empty localStorage and sessionStorage, empty document cookie string, no origin-private files. Changing language can store `goldenhour-language` in localStorage (`src/App.tsx:322,1288`). Downloads are separate files. |

The storage schema and writes are in `src/case-store.ts:4–39,49–77,98–160`. The original build reopened the newest case and offered no case deletion action. See [PS-01 verification](#ps-01-verification) for the follow-up. A fresh local import and reload returned `[ 'Blob', undefined, 113 ]` and `[ 'File', 'SyntheticPrivateLabel.png', 48428 ]` for constructor, name and size. The file picker passes the File through unchanged (`src/App.tsx:1544–1559`). The original audit could not test deletion because the control was absent. Clearing origin data would affect other data on that origin. It would leave separate ZIP downloads and the device’s own files outside the operation.

A deliberately unreadable synthetic PNG produced “Could not read this screenshot.” After reload the counts were `cases 1, decisions 0, originals 1, readings 0`. The original is committed before OCR (`src/App.tsx:466–521`). The worker printed three decoder diagnostics including `Image file /input cannot be read!` without the synthetic name or content. No production `.map` files were found with `find /tmp/gha.c8RJ3H/goldenhour -name '*.map'`.

## 3. Exported evidence

Both downloads were named `goldenhour-evidence.zip`. Running `node scripts/verify-pack.mjs` on each returned `Verified 4 payloads and manifest.` I decompressed both with fflate. Each contained these five entries.

- Two `originals/<random UUID>` entries matched the fixture PNG and sample text bytes exactly.
- `extracted-fields.json` contained one confirmed, six needs-confirmation and five unknown fields. Candidate values and source positions can remain visible even after a correction.
- `timeline.md` contained event times and generated paths.
- `manifest.json` recorded format, revision, export time, draft label and payload entries with SHA-256 checksums.

The three synthetic contact markers `SyntheticAsterX`, `0000098213` and `SyntheticLaneX` appeared in zero decompressed entries and zero stored case records. The export input selects only the revision, chosen originals and related readings and decisions (`src/App.tsx:844–872`). Paths are constant or UUID-based. No user filename, absolute path or traversal segment was present. See `src/evidence-pack/build.ts:54–103,139–158,187–210` and `src/evidence-pack/download.ts:42–46`.

The exclusion applies to the preparation fields. Identical information inside selected evidence remains in the original and may also appear in candidates. The ZIP is readable and its hashes check consistency. The UI warns about readability at `i18n/en.json:154–155`.

## 4. Untrusted text and OCR

`rg -n 'dangerouslySetInnerHTML|innerHTML|insertAdjacentHTML|document.write' src index.html prepare.html` returned no matches. Pasted originals and snippets render as React text children inside preformatted text and marks. Screenshot previews use temporary object URLs in image elements. OCR returns structured values through the same review rows, including extracted URLs as text (`src/App.tsx:169–187,218–261,579–582,601–616`, `src/review-fields.ts:54`, `src/messages.tsx:42–63`).

In a prepared offline context I imported the PNG and saw `tulip.fog@fakebank`. I then pasted an amount, a synthetic instruction, a literal `<b id="auditmark">probe</b>` and `https://example.invalid/`. Expanding the original returned `literal true elements 0 http []` for the literal string, matching DOM elements or active links, and HTTP requests. The source stayed in evidence. A screenshot encoding markup was **not run**. The available PNG contains a payment receipt. OCR rendering was checked by tracing the shared component and exercising that PNG.

## 5. External links and dial action

On both home screens after reload, the DOM contained one `tel:1930` link and seven HTTPS anchors, including repeated footer sources. The distinct HTTPS destinations were `https://cybercrime.gov.in/`, `https://cybercrime.gov.in/faq`, `https://i4c.mha.gov.in/FAQ.aspx` and `https://www.rbi.org.in/scripts/BS_ViewMasDirections.aspx?id=13140`. The query is a fixed document ID. No case fields, IDs or user-provided URLs appeared in these targets.

The HTTPS links use `rel="noreferrer"` without a new-window target. The HTML standard gives that token both no-referrer and noopener behavior. The dial link has no rel attribute and opens no new browsing context in markup. Both documents set no-referrer. The label and number use one verified phone rule. The portal comes from verified GH-04. See `src/App.tsx:128–149,357–367,775–789,1063–1087`, `src/home.tsx:52–70`, `src/rules/schema.ts:75–95` and the [HTML link processing rules](https://html.spec.whatwg.org/multipage/links.html#link-type-noreferrer).

Actual calls, complaint submissions and tests of third-party systems were **not run** by agreement. Source validation checks HTTPS syntax and credentials. Official provenance still depends on review of the bundled rows and ledger (`tests/rule-provenance.test.ts:30`).

## 6. Privacy claims against observed behavior

| Claim and location | Assessment |
| --- | --- |
| “Evidence stays in this browser. No uploads or account.” (`i18n/en.json:146`) | Supported for default case processing in both runs. No sign-in, evidence endpoint or upload was observed. Export creates a separate readable copy and Copy sends the chosen field to the system clipboard. |
| Shared-profile warning (`i18n/en.json:66–67`) and local storage description (`README.md:26–28`) | Supported. Anyone with access to that profile or code running on that origin can potentially access local case data. The storage boundary is the browser origin and profile. |
| “These contact details stay here until you close the app.” (`i18n/en.json:39`) | Incomplete. React holds the values in memory. An offline reload showed “Name / Not provided”. An intercepted clipboard call received `SyntheticAsterX` with zero HTTP requests. See `src/App.tsx:284–288,446–452,1306–1326,1397`. OS clipboard retention and sync were **not run** because the test used a simulated clipboard to protect the user’s existing clipboard. |
| Zero requests after setup and preparation-field exclusion (`docs/evidence/LOG.md:342,355`, `docs/evidence/EVIDENCE_PACK.md:5`) | Supported within the measured boundaries in §§1–3. The README correctly acknowledges host-visible requests and export access. |

An absolute “nothing sent from this device” would be inaccurate. The host receives ordinary asset requests and associated metadata, including a network address and browser headers. The current English trust line makes a narrower upload claim. Explicit calls and official links hand off to other services. Server-side log retention was **not run** because host administration is outside the agreed scope.

## 7. Cached guidance and updates

I installed the local build, set Chromium offline, fixed the page clock to 1 January 2030 with Playwright and reloaded the cached app. It displayed **Call 1930**, **Verified on 2026-12-04** and **Ready to use offline.** There was no age warning. This demonstrates the treatment of an old bundle. It makes no prediction about the future validity of the number.

GH-01 has a verification date and no expiry (`data/rules/reporting.json:3–16`). Rules are eagerly bundled. A withdrawn, corrected or expired rule becomes unavailable when that state is present in the installed bundle. Age alone never changes the result. The helpline displays a date and a pending flag only when specified. Guidance cards do not render those fields (`src/rules/index.ts:32–39,64–82`, `src/App.tsx:357–359,434–439,1062–1064`, `src/home.tsx:90–134`). A cached client cannot learn a later withdrawal while offline. Worker setup checks the controller URL and relies on browser updates at the same URL (`src/offline.ts:6–29`).

The simulated date covered aging. A real two-release withdrawal and activation test was **not run** because only one release was deployed and the audit excludes release changes. Loader tests cover pending, withdrawn and expired inputs (`tests/rules.test.ts:108–118`). The existing nationwide-scope question remains open (`docs/evidence/EVIDENCE_PACK.md:119`). This audit did not reverify official guidance.

## 8. Prohibited guidance and language fallbacks

I scanned all 167 values per catalogue in `i18n/en.json`, `hi.json` and `kn.json` (501 total) with Node over parsed JSON. The multilingual search covered payment and transfer commands, sharing credentials, OTP/PIN/CVV, remote access, installation, deletion, safety assurances and recovery promises. I inspected matches, including “Who made the transfer?” and Kannada labels for financial fraud, unavailable storage and missing input. None of the matches instructed a harmful action. I also checked shipped guidance and template paths in `src/App.tsx`, `src/prepare.tsx:18–55`, `src/home.tsx:90–134`, `src/messages.tsx:27–63`, `src/evidence-pack/build.ts:8,139–159,199–209` and the rules behind the home cards (`data/rules/reporting.json:49,263,784`). The pack adds a draft warning, field states, events and paths. Original evidence can itself contain unsafe instructions.

Both language registries marked all 167 entries pending native review, including 87 safety-critical entries per language. In separate local reloads with Hindi and Kannada selected, the accessible link remained “Call 1930” and showed “अंग्रेज़ी में दिखाया गया” or “ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ತೋರಿಸಲಾಗಿದೆ”. The English label is “Shown in English” (line 10 of each catalogue). The rule-backed phone link and conditional fallback are in `src/App.tsx:128–149`.

**Not run** — the named `must_not_say` suite. A search for that identifier in source, tests and scripts returned zero matches, and `package.json` defines no such command. NFR-005 requires it (`docs/requirements.md:37`). Keyword inspection cannot establish coverage of every paraphrase. Fluent human Hindi and Kannada review was **not run** because no reviewer participated. Prevention, complaint drafts, tracker and model output were **not run** because those flows are absent.

## 9. Dependency and licence evidence

| Command | Actual result |
| --- | --- |
| `npm audit --json` | Exit 1. Metadata reported 0 info, 0 low, 4 moderate, 0 high, 0 critical. Affected packages were glob, minimatch, workbox-build and vite-plugin-pwa. |
| `npm audit --omit=dev` | Exit 0. `found 0 vulnerabilities` |
| `npm test -- tests/rules.test.ts tests/evidence-pack.test.ts tests/no-hard-coded-rules.test.ts` | 3 files passed, 31 tests passed. |

The audit identifies glob and minimatch advisories and their downstream build tools. Four package findings include propagated effects. See [glob](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4), [minimatch amplification](https://github.com/advisories/GHSA-g3hv-75wg-m249) and [minimatch escaping](https://github.com/advisories/GHSA-c859-jr93-m5j4).

A Node count of `package-lock.json` package entries excluding the root found 536 licence declarations. MIT 460, Apache-2.0 28, ISC 18, BlueOak-1.0.0 11, BSD-2-Clause 10, BSD-3-Clause 6, Python-2.0 1, CC-BY-4.0 1 and MIT OR CC0-1.0 1. Production dependencies use MIT, Apache-2.0 and BSD-2-Clause. Dexie and Tesseract.js declare Apache-2.0. React, React DOM and fflate declare MIT. The bundled language models have an Apache-2.0 licence file at `public/ocr/LICENSE`. This inventory covers declarations. Legal compliance review was **not run** because the scope covers licence inventory.

The lockfile marks ESLint 9.39.5 and glob 11.1.0 unsupported (`package-lock.json:4361,4887`). Public npm registry metadata for all 18 direct packages showed the oldest modification date on Tesseract.js, 15 December 2025. That date alone cannot establish abandonment. Individual maintainer activity across all transitive repositories was **not run**. The maintenance check used lockfile deprecations and direct registry metadata.

The four initial JS assets total about 155.35 kB gzip from Vite’s individual estimates (56.08 + 12.55 + 77.68 + 9.04). OCR adds a 3,954,181-byte core, 111,162-byte worker and three compressed models of 1,967,599, 923,147 and 1,901,780 bytes. These downloads occur during setup even for a visitor who only opens the home screen.

## 10. GitHub Pages and browser policy

The live 200 document response included Strict-Transport-Security. The response header names captured by Playwright omitted Content-Security-Policy, X-Frame-Options, Permissions-Policy and Referrer-Policy. GitHub Pages provides no project-level custom response-header configuration in this deployment (`docs/adr/007-hosting.md:17`). The path-scoped service worker does not isolate IndexedDB or Cache Storage from other scripts running on the same origin. No other hosted project was tested.

Both HTML entry points already set meta CSP and no-referrer before resources (`index.html:6–7`, `prepare.html:6–7`). The policy restricts default and network sources, permits local blob workers and WebAssembly, permits inline styling, and denies objects, base changes and form submission. Same-origin requests remain possible. The policy cannot distinguish case data from public data or prevent every navigation.

A meta CSP applies after the browser parses it. It cannot enforce frame-ancestors, sandbox, report-uri or a report-only policy. It cannot supply Permissions-Policy, X-Frame-Options or independent response policies for worker scripts. Without framing protection a third party could present the UI in a misleading frame. A live framing demonstration was **not run** because this was a defensive configuration review. See [W3C CSP §3.3](https://www.w3.org/TR/CSP3/#meta-element).

## Boundaries

All inputs were synthetic. Testing used desktop Chromium in isolated browser contexts. Physical phones and other browser engines were **not run** because the checks used the project’s Chromium harness. Real user accounts were excluded. No real victim data, calls, complaints, third-party infrastructure tests or code fixes were part of the audit. The observations cover this release and the stated sessions. The report records the checks and results without committing raw browser traces or sample archives.
