# Evidence Log

Append-only. One entry per Codex session. Records only what actually happened.
Drafted by `$evidence-logger`, confirmed by the human. Model, effort and mode come from `/status` or the human; unknown = `UNKNOWN`.
Never edit or backfill earlier entries. A correction is a new entry that references the old one.
`scripts/check-log-integrity` verifies that every commit SHA below exists in git history.

## Entry template (copy for each session; do not fill in advance)

```
### S-<NNN> · <YYYY-MM-DD> · <prompt id> · stage:<stage>
- Mode: plan | goal | standard | review | exec | ultra
- Model / effort: <from /status>
- Skills: $...
- Goal text (if goal): <inline or link>
- Outcome: accepted | partly accepted | rejected
- Verification: <command + result>
- Commits: <sha>[, <sha>]
- Why this model/effort: <one sentence>
- Substitution (if any): <planned model/effort -> actual, and why>
- Retro: <what went wrong, what you rejected or changed by hand>
```

## Entries

<!-- Entries go below this line. Leave empty until the first real session. -->
- 2026-12-03: Initial publication used the GitHub connector after local push authentication failed; local and remote hashes diverged, then local `main` was aligned to `origin/main` (`6c263c2a8c4f0efd82f8a2292e69d16d6eba9089`).

### S-001 · 2026-12-03 · P01 · stage:understand · logged late

- Mode: goal
- Model / effort: UNKNOWN / UNKNOWN
- Skills: $source-verifier, $evidence-logger
- Goal text (summary): Build a claim ledger from approved official sources and mark unsupported claims `UNVERIFIED`.
- Outcome: accepted. Created the ledger and resumed source verification on 4 December.
- Verification: The initial structure check passed for 25 rows. After resuming, validation passed for 52 rows, with 34 verified and 18 unverified. The longest excerpt was 176 characters. `npm run verify-rules` could not start because `npm` was unavailable.
- Commits: `b7dec9270f1d4faf08964b46ccb4fb8b37d3e154` (late catch-up)
- Why this model/effort: UNKNOWN
- Retro: Work began on `stage/plan/git-setup-hardening`. The missing seed list blocked source verification until it appeared. The ledger was committed later.

### S-002 · 2026-12-04 · seed fix · stage:understand · logged late

- Mode: standard
- Model / effort: UNKNOWN / UNKNOWN
- Skills: none
- Outcome: accepted. Updated `docs/research/seed-sources.md`.
- Verification: A Python check confirmed three removals, seven additions, and preservation of the bank placeholder.
- Commits: `b7dec9270f1d4faf08964b46ccb4fb8b37d3e154` (late catch-up, includes `seed-sources.md`)
- Why this model/effort: UNKNOWN
- Retro: Three links had failed to load. The edit used the replacements supplied by the user and happened on `stage/plan/git-setup-hardening` before `stage/understand/seed-fix` was created. The file was committed later.

### S-003 · 2026-12-04 · P01b · stage:understand · logged late

- Mode: goal (session closeout: “It records goal mode”)
- Model / effort: UNKNOWN / UNKNOWN
- Skills: $source-verifier, $evidence-logger
- Goal text (summary): Add sourced rows for the two RBI amendments while preserving the existing ledger.
- Outcome: accepted. Added 22 amendment rows, 11 per amendment.
- Verification: Matched all 22 excerpts to the cited RBI provisions. Python checks confirmed row counts, excerpt limits, applicability dates, and byte-for-byte preservation of prior ledger content. `npm run verify-rules` could not start because `npm` was unavailable.
- Commits: `b7dec9270f1d4faf08964b46ccb4fb8b37d3e154` (late catch-up)
- Why this model/effort: UNKNOWN
- Retro: This session extended the ledger begun on `stage/plan/git-setup-hardening`. The amendment rows distinguish the January 2027 applicability date from the 2025 rules. The changes were committed later. S-004 marked all 22 amendment rows partial because each claim was broader than its excerpt, which was capped at 200 characters.

### S-004 · 2026-12-04 · verification · stage:understand · logged late

- Mode: goal (session closeout: “The evidence-log draft records goal mode”)
- Model / effort: UNKNOWN / UNKNOWN
- Skills: $source-verifier, $evidence-logger
- Goal text (summary): Recheck each verified ledger row against its official source and record the result.
- Outcome: partly accepted. Wrote `docs/research/verification-report.md`.
- Verification: Report checks passed. The 56 verified rows yielded 30 pass, 25 partial, 0 fail, and 1 could-not-refetch. All 18 unverified rows retained resolution criteria. The ledger matched the pre-audit copy byte for byte. `npm run verify-rules` could not start because `npm` was unavailable.
- Commits: `b7dec9270f1d4faf08964b46ccb4fb8b37d3e154` (late catch-up)
- Why this model/effort: UNKNOWN
- Retro: The cited GH-02 PDF returned HTTP 404. The report recorded a separate official release as corroboration and retained the fetch result. The audit covered the ledger begun on `stage/plan/git-setup-hardening`, and the report was committed later. Of the 25 partial rows, 22 are the RBI 2026 rows from P01b. Replacing the dead GH-02 link and narrowing the partial claims are still pending.

### S-005 · 2026-12-04 · P02 · stage:understand · logged late

- Mode: plan
- Model / effort: UNKNOWN / UNKNOWN
- Skills: $evidence-logger (consulted)
- Outcome: accepted. Drafted `docs/research/taxonomy.md` and `docs/research/journey.md`.
- Verification: Python checks passed for six taxonomy scenarios, the out-of-scope pointer, six journey phases, four decision branches, claim references, and internal links.
- Commits: `6fd2445f2bfa6405e831bc2cf29965b85623a5b3` (late catch-up)
- Why this model/effort: UNKNOWN
- Retro: The documents drew on the ledger begun on `stage/plan/git-setup-hardening` and labeled scenario assumptions and unresolved claims. Both documents were committed later.

### S-006 · 2026-12-04 · P03 · stage:understand · logged late

- Mode: plan
- Model / effort: UNKNOWN / UNKNOWN
- Skills: UNKNOWN
- Outcome: accepted. Drafted `docs/requirements.md` and `docs/hazards.md` with 24 requirements and 24 hazards.
- Verification: Python checks passed for all 24 requirement–test–hazard mappings, all eight hard-rule mappings, ledger references, local links, and six scenario walkthroughs. Product tests remained planned.
- Commits: `2f05fa8d911524b466675e62dba198b8f25229b6` (late catch-up)
- Why this model/effort: UNKNOWN
- Retro: The documents built on research begun on `stage/plan/git-setup-hardening` and incorporated agreed decisions on stale rules, reviewed translation fallbacks, and confirmation of critical OCR fields. Both documents were committed later.

### S-007 · 2026-12-05 · log-catchup · stage:plan

- Branch: `stage/plan/log-automation`
- Mode: standard
- Model / effort: gpt-6.2-sol / Low
- Skills: $evidence-logger
- Outcome: accepted
- Verification: `git diff --check` passed before both commits. `git log --oneline -3` showed the two requested commits. `git status` reported a clean working tree.
- Commits: `77082e0`, `b540b04`
- Why this model/effort: UNKNOWN
- Retro: The historical session records supplied no confirmed model or effort values, so all six entries use `UNKNOWN`.

### S-008 · 2026-12-05 · log-correction · stage:plan

- Branch: `stage/plan/log-automation`
- Mode: standard
- Model / effort: gpt-6.2-sol / Low
- Skills: $evidence-logger
- Outcome: Appended user-stated model, effort, and mode corrections for S-001 through S-006.
- Verification: Compared the original log with the prior Git revision and checked that the append preserved it byte for byte.
- Commits: Recorded by the commit containing this entry.
- Why this model/effort: UNKNOWN
- Retro: The six late entries first recorded `UNKNOWN` because no session record confirmed the values. The user then stated they ran the playbook's intended model and effort for each.

| Session | Model / effort / mode | Source |
| --- | --- | --- |
| S-001 P01 | gpt-6.2-sol / High / goal | user-stated, not confirmed by /status or session records |
| S-002 seed fix | gpt-6.2-sol / Low / standard | user-stated, not confirmed by /status or session records |
| S-003 P01b | gpt-6.2-sol / High / goal | user-stated, not confirmed by /status or session records |
| S-004 verification | gpt-6.2-astra / High / goal | user-stated, not confirmed by /status or session records |
| S-005 P02 | gpt-6.2-sol / High / plan | user-stated, not confirmed by /status or session records |
| S-006 P03 | gpt-6.2-astra / High / plan | user-stated, not confirmed by /status or session records |

### S-009 · 2026-12-06 · P04 · stage:plan

- Branch: `stage/plan/architecture`
- Mode: plan
- Model / effort: gpt-6.2-astra / High (user-stated, not confirmed by `/status`)
- Skills: $evidence-logger
- Outcome: Architecture documents committed. Human acceptance pending.
- Verification: `git diff --cached --check` passed. A document check confirmed seven complete ADRs, all local links in the 11 new documents resolved, and all 24 requirements mapped to their test IDs, types and hazards. Only section 4 of `AGENTS.md` changed. Runtime tests remain pending implementation.
- Commits: `2119dc2`
- Why this model/effort: Architecture and threat-model decisions affect safety and privacy.
- Retro: Separating OCR asset preparation from worker startup allowed the design to support first-use offline recognition and a lightweight call screen. The draft first recorded mode `standard` and model `UNKNOWN` because no META line was sent.

### S-010 · 2026-12-06 · P05 · stage:plan

- Branch: `stage/plan/scaffold`
- Mode: goal
- Model / effort: gpt-6.2-sol / Medium (user-provided META)
- Skills: None for P05, per META. Used `$evidence-logger` to prepare this draft.
- Outcome: Scaffold and CI workflow committed. Human acceptance pending.
- Verification: A fresh clone passed `npm ci`, `npx playwright install chromium`, `npm run build`, `npm run lint`, `npm run typecheck`, `npm test` (1 passed), and `npm run test:e2e` (1 passed). `npm run dev` started successfully. After the message change, `git diff --exit-code 2fde12e HEAD` confirmed identical files and `git status -sb` showed a clean tree.
- Commits: `0d51fb2`
- Why this model/effort: Scaffold with clear pass/fail checks and no deep design decisions, so the default Sol at Medium.
- Retro: Playwright’s preview server could not bind to localhost in the sandbox. The same smoke command passed with approval to run outside it. npm reported four moderate advisories during installation.
- Retro: The scaffold commit message was revised after the first commit; git diff --exit-code confirmed the files were identical. No other issues.

### S-011 · 2026-12-06 · P05-review · stage:review

- Branch: `stage/plan/scaffold` during review. PR #5 had already merged into `main`.
- Mode: review, invoked as `@review`.
- Model / effort: `gpt-6.2-sol / UNKNOWN`.
- Skills: `review-agent` for the review and `@evidence-logger` for this draft.
- Outcome: Accepted. One P2 finding in `tests/smoke.spec.ts`. The smoke test lacks the HR-3 assertion that the app makes zero network requests after load. The fix is planned for the next session.
- Verification: Reviewed `git diff f21c54b..main` after PR #5 merged.
- Commits: Reviewed merge commit `b500eed`.
- Why this model/effort: `UNKNOWN`.
- Retro: The earlier attempt returned “No findings” only because `git diff main...HEAD` was empty after the merge. Reviewing the merged range surfaced the missing assertion.

### S-012 · 2026-12-06 · P05-fix · stage:review

- Branch: `stage/review/scaffold-fixes`
- Mode: standard
- Model / effort: `gpt-6.2-sol / Medium` (user-provided META)
- Skills: None for the fix. Used `$evidence-logger` to prepare this draft.
- Outcome: Added Playwright assertions for zero cross-origin requests and zero requests during the two seconds after the app settles.
- Verification: The deliberate external fetch caused Playwright to report `Error: cross-origin requests during the test`, `Expected: []`, `Received: ["https://example.invalid/"]`, and `1 failed`. The post-load assertion also failed on the same request. After reverting the fetch and rebuilding, `npm run lint`, `npm run typecheck`, `npm test` (1 passed), and `npm run test:e2e` (1 passed) all succeeded.
- Commits: `0c809a5`
- Why this model/effort: Small, well-defined test fix with a clear pass/fail check, so the default Sol at Medium was enough.
- Retro: Fixed the P2 review finding from the post-merge review of the scaffold; verified the new test fails with a deliberate external request and passes after reverting.

### S-013 · 2026-12-07 · P06 · stage:plan

- Branch: `stage/plan/skills`
- Mode: standard
- Model / effort: `gpt-6-luna / High` (user-provided META)
- Skills: `$skill-creator` for the skill updates and `$evidence-logger` for this draft.
- Outcome: Tightened four skill descriptions and added three should-trigger and three should-not-trigger examples per skill. Reviewed each description against its instructions.
- Verification: `git log -5 --stat` showed all four description edits and all four new reference files in the commit. Each reference contained six prompts. `git diff --check HEAD^ HEAD` passed, and `git status --short --branch` showed a clean working tree. The prompts were reviewed as examples. Automatic skill selection was not tested.
- Commits: `02895140f8d602b90646ed84c5591b99df680ace`
- Why this model/effort: Repetitive, well-defined edits with clear checks, so Luna at High, as the playbook recommends for repeatable work.
- Retro: The first pass reworded the evidence-logger description to allow appending without user confirmation; I caught it in the diff and had it fixed before committing.

### S-014 · 2026-12-07 · P07 · stage:design

- Branch: `stage/design/flows`
- Mode: plan (user-provided META)
- Model / effort: `gpt-6.2-sol / Medium` (user-provided META)
- Skills: None for P07, per META. Used `$evidence-logger` to prepare this draft.
- Outcome: Committed the first-hour flow and English catalogue, then specified visible placement for the language switch and both evidence input choices.
- Verification: Parsed 121 unique English strings, checked referenced keys and local links, and confirmed that all strings fit the 12-word limit with sample placeholder values. Checked for embedded reporting destinations and excluded claims. Counted one tap from launch to the dialler in the written flow. `git diff --check` passed for the clarification, and `git status --short --branch` showed a clean tree after the commit. Device walkthroughs remain planned.
- Commits: `b924ce13a06b7b2f42f4b4e67f8735c8fc461ab7`, `017e5758519e5ad7e7374c4472d7156784e7ed4d`
- Why this model/effort: UX flow design with clear constraints and no safety-critical code, so the default Sol at Medium.
- Retro: The first version left the language switch and the screenshot or pasted-text choice implicit; I asked for their placement to be stated and counted the taps.

### S-015 · 2026-12-08 · P08 · stage:design

- Branch: `stage/design/i18n-drafts`
- Mode: standard
- Model / effort: `gpt-6-luna / High` (user-provided META)
- Skills: None for P08, per META. Used `$evidence-logger` to prepare this draft.
- Outcome: Committed Hindi and Kannada catalogue drafts, per-string native-review flags, and the 15-key review-first sheet.
- Verification: Translations are machine drafts, unreviewed by a human. Key parity and placeholder checks passed with 0 mismatches. `git log -5 --stat` shows commit `fefb47e` includes the four requested files. `git status --short --branch` shows the worktree is clean.
- Commits: `fefb47e6b41f7e15c32f50ac44066f84efb3d44c`
- Why this model/effort: High-volume, repetitive translation with mechanical checks, so Luna at High.
- Retro: No issues found in checks; native review is still pending.

### S-016 · 2026-12-08 · P09 · stage:build

- Branch: `stage/build/rules`
- Mode: goal
- Model / effort: `gpt-6.2-sol / High` (user-provided META)
- Skills: `$source-verifier` for the rules work and `$evidence-logger` for this draft.
- Outcome: Implemented the typed rules loader, shared schema, local verifier, and CI check. Imported 74 rows from the existing ledger and verification report, with 30 verified and 44 unverified.
- Verification: Removing `source_url` from GH-01 made `npm run verify-rules` exit 1 with `data/rules/reporting.json [GH-01]: missing source_url`. The file was restored byte for byte, and verification then passed. Lint, typecheck, build, 29 unit tests, and one Playwright smoke test passed. `git diff --cached --check` passed before commit. `git status --short --branch` showed a clean working tree afterward. After the commit, the user ran `npm run verify-rules`, `npm run lint`, `npm run typecheck`, `npm test`, and `npm run test:e2e` locally. The pasted output shows all checks passed, with 74 rules validated, 29 unit tests passed, and one Playwright smoke test passed.
- Commits: `82507f76a26413061efc7bf44edc72f2cf26f3ca`
- Why this model/effort: Rules logic decides what the app may claim, so High effort.
- Retro: The first lint run caught undeclared Node globals in the verifier. Explicit imports resolved the errors.

### S-017 · 2026-12-09 · P10 · stage:build

- Branch: `stage/build/extraction`
- Mode: goal for implementation (user-provided META), standard for seed preparation
- Model / effort: `gpt-6.2-sol / High` (user-provided META)
- Skills: `$synthetic-case-forge` for the seed cases and `$evidence-logger` for this draft.
- Outcome: Created ten hand-labelled seed cases, recorded the user’s three-case spot-check, and committed offline OCR, deterministic parsing, confirmation states, and the eval baseline.
- Verification: `npm run test:eval` used 10 seed cases, including simulated OCR text, and reported 100% exact match on all eight fields. Account, IFSC, and URL each had one populated example. The 100% result is a development baseline, not a measure of generalisation. Lint, typecheck, rules verification, build, 33 unit tests, and two Playwright tests passed. Playwright tested a synthetic screenshot separately and observed zero HTTP(S) requests during offline extraction. `git diff --cached --check` passed before commit, and `git status --short --branch` showed a clean working tree afterward.
- Commits: `a607d24be64ae381631dcbb094cd4f2126d88b91` (seed cases and review), `f48b158797fef29fcf4a587385216b1d22db8050` (extraction pipeline and eval baseline)
- Why this model/effort: Offline OCR and parser correctness needed High effort, Add a real reason ("Core parsing logic for payment fields, so High effort"). so Sol at High.
- Retro: The first offline OCR run failed during Tesseract model initialisation. Passing language names and serving the prepared model blobs inside the worker resolved the failure.

### S-018 · 2026-12-11 · P10-holdout · stage:test

- Branch: `stage/test/holdout`
- Mode: goal (user-provided META)
- Model / effort: `gpt-6.2-sol / High` (user-provided META)
- Skills: `$synthetic-case-forge` for the fixtures and `$evidence-logger` for this entry.
- Outcome: Evaluated 12 synthetic cases authored before reading `src/extract`, per Codex's account; not independently written. Added a directory argument to the evaluator and recorded the user's three-case spot-check.
- Verification: The initial held-out run matched 59/96 field checks. The parser extensions later committed as `09b504f` handled the receipt, bank transfer, wrapped UTR, and chat layouts and raised the score to 95/96. The remaining mismatch was `upi-merged-ocr-en-001`. Its input contained a time and zone but no date. At the user's instruction, the expected timestamp was corrected to `null` in `56387c9`, which was committed separately before the parser changes. Final runs of `npm run test:eval` and `npm run test:eval -- evals/holdout` achieved 100% exact match on all eight fields across 10 seed cases and 12 held-out cases. Lint, typecheck, build, 37 unit tests, and two Playwright tests passed.
- Commits: `2ab6356bc68fc4d44dd7233a939d14daacfb1d59` (evaluator and spot-check), `56387c9838c0ca18fa29fd423d18b91cf2b66b6a` (label correction), `09b504f2456c99942066db53a913852c63692c7b` (parser and regression tests).
- Why this model/effort: Parser fixes against measured failures, so High effort.
- Retro: The first held-out run exposed parser gaps and an expected date absent from the input. The parser was extended using those failures, and the user directed the separate correction to `null`. Because these cases were used to tune the parser, their final score is no longer an unbiased measure. An independent evaluation set is planned.

### S-019 · 2026-12-12 · P11 · stage:build · logged late

- Branch: `stage/build/call-ready` during implementation. Committed on `stage/design/ux-pass`.
- Mode: standard
- Model / effort: `gpt-6.2-sol / Medium`
- Skills: `$evidence-logger` for this draft.
- Outcome: Built the Call-Ready launch screen and offline evidence intake. Added Dexie as the only new dependency, with the user’s approval.
- Verification: Lint, typecheck, 41 unit tests, the seed eval, and 3 end-to-end tests passed. The user checked the flow manually in a browser at 360 px. No real-device test was performed.
- Commits: `2c433123e2f2f01d7f569363316a72bddc60e88a`
- Why this model/effort: Core UI against a written spec with clear tests, so the default Sol at Medium
- Retro: Plain buttons and reviewing one detail per screen made the flow confusing in manual testing.

### S-020 · 2026-12-12 · P11b · stage:design · logged late

- Branch: `stage/design/ux-pass`
- Mode: plan, then implementation
- Model / effort: `gpt-6.2-sol / High`
- Skills: `$evidence-logger` for this draft.
- Outcome: Redesigned the first screen and evidence review after manual testing. Made calling the primary action and grouped evidence details into one review list.
- Verification: All 43 unit tests and 3 end-to-end tests passed. The browser flow verified one-tap dialing, explicit confirmation, persistence after reload, and zero requests after load.
- Commits: `2145137d8bed3364c60da4e2b2b3908b2fc4fa34`
- Why this model/effort: UI work constrained by safety rules, so a deliberate setting
- Retro: The first pass left navigation confusing. The second pass replaced the screen-by-screen review with one list while keeping confirmation separate for each field.

### S-021 · 2026-12-12 · P11c · stage:design · logged late

- Branch: `stage/design/visual-pass`
- Mode: plan, then implementation
- Model / effort: `gpt-6.2-sol / Medium`
- Skills: `$evidence-logger` for this draft.
- Outcome: Added shared visual tokens and polished Call-Ready, Saved evidence, and Review. Captured three 360 px screenshots using synthetic evidence.
- Verification: Build, lint, typecheck, 43 unit tests, and 3 end-to-end tests passed. The seed eval achieved 100% exact match on all eight fields.
- Commits: `20bcb4369c9c6d0450eb8862bac6c72e4c9aea65`
- Why this model/effort: UI work constrained by safety rules, so a deliberate setting
- Retro: The HR-2 scanner flagged two SVG coordinate sequences as phone-like. Changing the SVG path syntax resolved the failure without loosening the scanner.

### S-022 · 2026-12-13 · P10-ci-fix · stage:review

- Branch: `stage/review/ci-fix`
- Mode: standard
- Model / effort: `gpt-6.2-sol / High`
- Skills: `$evidence-logger` for this draft.
- Outcome: Replaced runtime canvas rendering in both OCR tests with one fixed synthetic PNG. Added failure traces and a CI artifact upload for the traces and HTML report.
- Verification: Reproduced both reported failures on Ubuntu. The font comparison returned `null` for the default render and the expected UPI ID for Liberation Mono and the fixed PNG. All 60 assertion expressions were unchanged. The complete CI command list passed in fresh Ubuntu and macOS clones. GitHub-hosted job not yet rerun at time of commit; result to be checked on the Actions tab.
- Commits: `5029f704ebce370b33864b46a9ab6a505d36c70d`
- Why this model/effort: Debugging a CI-only failure needed careful root-cause work, so High effort.
- Retro: CI was red from P10 onward and went unnoticed for about two days because results were checked locally and not on the Actions tab.

### S-023 · 2026-12-13 · P11d · stage:design

- Branch: `stage/design/home-redesign`
- Mode: plan, then implementation after approval
- Model / effort: `gpt-6.2-sol / Medium`
- Skills: `$evidence-logger` for this draft.
- Outcome: Implemented the approved illustrated home with a rules-driven Call action, official-source links, saved-case progress, and direct screenshot and pasted-text entry. Added no dependencies. Flagged new Hindi and Kannada fallbacks for native review.
- Verification: Lint, typecheck, build, rule validation, 45 unit tests, and 3 Playwright tests passed. The 10-case seed eval reached 100% exact match across all eight fields. Existing assertions were preserved. Chromium checks at 360 px and 1280 px showed real case progress from synthetic evidence, 48 px minimum targets, and zero post-load requests.
- Commits: `cad73f2c580b30c364bbf19a251f5bbd0944720d`
- Why this model/effort: Visual implementation within strict safety rules, so the default Sol at Medium.
- Retro: The HR-2 scanner flagged inline SVG coordinates. Updated the SVG syntax and kept the scanner intact. Adjusted the mobile headline after the first capture showed it too close to the illustration.

### S-024 · 2026-12-13 · P11d-review · stage:review

- Branch: `stage/design/home-redesign`
- Mode: review
- Model / effort: `gpt-6.2-sol / High`, confirmed by the user.
- Skills: `$review-agent` for the review, `$evidence-logger` for this draft.
- Outcome: Invoked as `@review` on `git diff main...HEAD`. Reported five findings, three P2 and two P3. The user accepted all five.
- Verification: Read-only review of the diff, call sites, and existing assertions. GitHub CI has not yet rerun for the follow-up fix.
- Commits: No review commit. Reviewed through `7ae43ccb610e1efa3577cca8d73c9620e598438d`.
- Why this model/effort: Review of a large UI change touching safety rules, so High effort
- Retro: The review found gaps around failed imports, the unavailable-helpline fallback, pending storage, and the difference between a loader hint and visible guidance.

### S-025 · 2026-12-13 · P11d-fix · stage:review

- Branch: `stage/design/home-redesign`
- Mode: standard
- Model / effort: `gpt-6.2-sol / Medium`
- Skills: `$evidence-logger` for this draft.
- Outcome: Cleared stale retries when switching evidence methods from home, restored the verified portal as the primary launch fallback online, removed the hard-coded SMS instruction, added a case-loading state, and tested source-only rendering for an unverified row.
- Verification: All five regression tests failed before the fixes and passed afterward. The exact workflow commands passed in a fresh Ubuntu clone under `/tmp`: 74 rules validated, 47 unit tests passed, the seed eval reached 100% across all eight fields, and 5 Playwright tests passed. GitHub CI has not yet rerun.
- Commits: `fafe8202ceb5ec22a9628d92f67f31f9d68801ab`
- Why this model/effort: Targeted bug fixes with regression tests, so Medium
- Retro: The portal test initially inherited Node’s missing online state. Explicitly setting online and offline states made both branches testable. The unverified-rule test now checks what the user sees.

### S-026 · 2026-12-14 · P12 · stage:build

- Branch: `stage/build/evidence-pack`
- Mode: goal
- Model / effort: `gpt-6.2-sol / High`, confirmed by the user.
- Skills: `$evidence-logger` for this draft.
- Outcome: Added offline evidence-pack export, revision checks, an independent ZIP verifier, and format documentation.
- Verification: The exact workflow commands passed in a fresh Ubuntu clone. Verified 74 rules, 51 unit tests, 6 Playwright tests, and 100% seed eval exact match. The deliberate timeline tamper exited `1`, and the restored ZIP verified. Exclusion of name, mobile number and address from exports was not demonstrated with a deliberate break; covered by an automated test. GitHub-hosted CI has yet to run for this commit.
- Commits: `51a46fb3ae81db47621fbf2260c9b07811f64cd1`
- Why this model/effort: Integrity and privacy logic, so High effort.
- Retro: The initial `fflate` pin triggered an npm advisory. Upgraded to `0.8.4` and reran the full Linux workflow before committing.

### S-027 · 2026-12-15 · P23 · stage:ship

- Branch: `stage/ship/deploy`
- Mode: standard
- Model / effort: `gpt-6.2-sol / Medium`
- Skills: `$evidence-logger` for this draft.
- Outcome: Adopted GitHub Pages, added the deployment and public verification workflow, and delivered the sample receipt and README.
- Verification: All nine CI commands passed in a fresh Ubuntu clone. Chromium verified first-visit setup, the `/goldenhour/` service-worker scope, cached OCR, and zero network requests after setup. Public deployment remains pending. The proposed URL returned HTTP 404.
- Commits: `79d28bb07b1868889622789d6db754075448e037`
- Why this model/effort: Deployment and documentation with clear checks, so the default Sol at Medium.
- Retro: The first Playwright run rejected the JSON fixture import. Adding Node’s JSON import attribute resolved it before the full Linux run.

### S-028 · 2026-12-15 · P24 · stage:automate

- Branch: `stage/automate/source-watch`
- Mode: goal
- Model / effort: `gpt-6.2-sol / Medium`
- Skills: `$source-verifier` for the local review wrapper, `$evidence-logger` for this draft.
- Outcome: Added the verified-source inventory, Playwright watcher, weekly and manual issue workflow, local draft-update wrapper, and CLI transcript excerpt.
- Verification: The live dry run found 29 of 30 excerpts present. GH-13 was `could-not-check`. A deliberate change to a temporary GH-01a excerpt reported `changed`, then `present` after restoration. All nine CI commands passed in a fresh Ubuntu clone. The user ran `scripts/propose-rule-update.sh GH-01` locally with Codex CLI `v0.172.0`, using `gpt-6.2-sol` at medium effort in a read-only sandbox without working network access. The CLI drafted a downgrade of GH-01 to `unverified` because it could not fetch the cited page. The draft was not applied, and `data/rules` was unchanged. The demo identified the same wording in an official PDF scoped to Delhi only. GH-01’s nationwide scope remains for human review. The committed demo is an excerpt of the CLI transcript.
- Commits: `85cff7c8a70cd8f984e9918e679af78b458081c2`
- Why this model/effort: Tooling with clear checks, so Sol at Medium
- Retro: The first run missed collapsed FAQ text and misread nested markup. Reading the rendered document fixed both. MyUPI remains `could-not-check`. The Codex draft stayed unapplied because the fetch failure reflected a sandbox limitation and did not establish a source change.

### S-029 · 2026-12-21 · P15 · stage:test

- Branch: `stage/test/independent`
- Mode: standard
- Model / effort: `gpt-6-luna / High`
- Skills: `$synthetic-case-forge`, `$evidence-logger`.
- Outcome: Added 20 new synthetic extraction cases across UPI, NEFT/IMPS, card, multilingual, noisy OCR, chat, call transcript, and benign look-alike inputs. Kept the 10 odd-numbered cases for tuning and moved the 10 even-numbered cases into a reserve for one final measurement.
- Verification: The original 20-case run of `npm run test:eval -- evals/independent` exited 1. Exact match: UTR 7/20, amount 7/20, timestamp 4/20, beneficiary UPI 13/20, account 17/20, IFSC 17/20, phones 19/20, URLs 20/20. The full per-case failures and parser outputs were reported in-session. Cases were written by Luna without reading the parser or earlier fixtures, per Luna’s account. The cases are not independent of Codex as a tool. The audit found that `Rs. 1.2O0.50` did not establish the expected `1200.50` amount in `card-kannada-noisy-017`. At the user's instruction, the expected amount was corrected to `null` in a separate commit and recorded in `evals/REVIEWED.md`. The tuning rerun exited 1 and scored 3/10, 7/10, 1/10, 6/10, 9/10, 9/10, 9/10 and 10/10 in the same field order. The reserve baseline from the prior pooled output was 4/10, 1/10, 3/10, 7/10, 8/10, 8/10, 10/10 and 10/10. The reserve was not rerun after the split. Git recorded all 10 moves as content-identical renames.
- Commits: `c8f651d23d98868e6576b7a759ee783e9d012b55`, `67004e7824d3f920c868ac9b6d97c32e988cdc3e`, `6b9f0d3a6bca2a053cadd178a8159180e480150c`
- Why this model/effort: High-volume synthetic case authoring with hand-written labels and an audit, so Luna at High effort.
- Retro: The Kannada card amount contains an extra decimal separator that makes the expected amount ambiguous after the OCR substitution. The reserve was designated after the initial run had already exposed its outputs. The split keeps those cases out of subsequent tuning.

### S-030 · 2026-12-21 · P15 follow-up · stage:test

- Branch: `stage/test/independent`
- Mode: standard
- Model / effort: `gpt-6-luna / High`
- Skills: `$synthetic-case-forge`, `$evidence-logger`.
- Outcome: Verified the amount correction, canonical labels in the accessible tuning cases, and the even/odd directory split. The existing S-029 entry remains intact.
- Verification: First measured pooled results were UTR 7/20, amount 7/20, timestamp 4/20, UPI 13/20, account 17/20, IFSC 17/20, phones 19/20 and URLs 20/20. After the amount correction and format canonicalisation, the odd-numbered tuning half scored UTR 4/10, amount 9/10, timestamp 1/10, UPI 6/10, account 9/10, IFSC 9/10, phones 9/10 and URLs 10/10. The even-numbered reserve's prior pooled baseline was 4/10, 1/10, 3/10, 7/10, 8/10, 8/10, 10/10 and 10/10 in that field order. The reserve was not re-read or re-scored after the split. The initial full 20-case figures predate canonicalisation. The phone list for `chat-multiple-en-007` still includes the described bank sample line `0000012345`, flagged for review in `docs/evals-label-canonicalisation.md`. The current tuning eval exited 1.
- Commits: `67004e7824d3f920c868ac9b6d97c32e988cdc3e`, `a936c2d`, `6b9f0d3a6bca2a053cadd178a8159180e480150c`
- Why this model/effort: High-volume eval label review with format and provenance checks, so Luna at High effort.
- Retro: The reserve had already been exposed in the first pooled run before it was moved. Its listed score is that earlier baseline, not an untouched final measurement. The existing S-029 entry was not edited because the evidence log is append-only.

### S-031 · 2026-12-21 · P15 · stage:test

- Branch: `stage/test/independent`
- Mode: standard
- Model / effort: `gpt-6-luna / High`
- Skills: none.
- Outcome: Finished timestamp label canonicalisation for three cases whose labels differed from the parser only in notation.
- Verification: Tuning-half exact match was UTR 4/10, amount 9/10, timestamp 4/10, UPI 6/10, account 9/10, IFSC 9/10, phones 9/10, URLs 10/10. The eval exited 1.
- Commit: `6eab7ab`
- Why this model/effort: Mechanical label correction with clear checks, so Luna at High
- Retro: The first canonicalisation missed three timestamp labels. The incomplete table was caught on review and corrected.

### S-032 · 2026-12-24 · P27 · stage:automate

- Branch: `stage/automate/evidence-pack`
- Mode: standard
- Model / effort: `gpt-6-luna / High` (user-provided META)
- Skills: `$evidence-logger` for the log entry.
- Outcome: Assembled the Evidence Pack and computed statistics, added the integrity checker and documented exception, and clarified the mode and independent-set results.
- Verification: The integrity check exited 0 and printed the accepted exception for `2fde12e`. The stats script counted 31 sessions. The final fresh-clone CI list passed with 63 unit tests and 7 Playwright tests. The seed eval passed. npm reported 4 moderate vulnerabilities.
- Commits: `d9820cd`, `00a2ccc`, `78784cf`, `6b3ef98`, `4b15a74`
- Why this model/effort: Evidence synthesis with explicit integrity gaps and computed counts, so Luna at High.
- Retro: The pack's integrity check initially failed on a SHA from a scratch clone. A documented exception resolved the failure while preserving checks for other missing SHAs. Fresh-clone lint also caught missing Node imports, which were fixed before the passing run.

### S-033 · 2026-12-25 · P28 · stage:ship

- Branch: `stage/ship/readme-final`
- Mode: standard
- Model / effort: `gpt-6.2-sol / Medium` (user-provided META)
- Skills: `$evidence-logger` for the log entry.
- Outcome: Updated README.md with the live site, home screenshot, evidence links, Git history check, per-field extraction results and release limitations.
- Verification: `npm run lint` and `git diff --check` passed. `npm test` passed 64 tests across 8 files. Git confirmed that the commit changed only README.md and the working tree was clean.
- Commit: `af4e7a7`
- Why this model/effort: UNKNOWN
- Retro: I used “synthetic cases” because the evaluation includes chat evidence. I also clarified that the reserve scores came from the original run before the split.

### S-034 · 2026-12-25 · P29-audit · stage:review

- Branch: `stage/review/audit`
- Mode: plan
- Model / effort: `gpt-6.3-astra / Medium` (user-provided META)
- Skills: `$plan:plan`, `$privacy-safety-audit`, `$evidence-logger`
- Outcome: Completed the end-to-end privacy and safety audit. Recorded ten findings across ten areas, including two high, six medium and two low-severity findings.
- Verification: Local and deployed Chromium checks recorded 20 public asset requests per origin and zero network requests during case handling after setup. Both exported ZIPs passed verification and excluded preparation-field markers. Storage inspection, simulated stale rules, multilingual guidance scans and dependency audits completed. All 31 targeted unit tests passed. Production dependencies reported zero vulnerabilities, with four moderate findings in the full dependency tree. Unexecuted checks and reasons are documented in the report.
- Commit: `5f9862d`
- Why this model/effort: Privacy and safety audit across the whole app, so Astra at Medium.
- Retro: The audit exposed missing case deletion, indefinite cached helpline guidance and a missing automated prohibited-guidance suite. It also established that the zero-network guarantee depends on offline setup having finished.

### S-035 · 2026-12-25 · P29-fix · stage:review

- Branch: `stage/review/audit`
- Mode: goal
- Model / effort: `gpt-6.2-sol / High` (user-provided META)
- Skills: none
- Outcome: Closed PS-02 with the agreed 30-day freshness reminder. Documented nine outstanding findings in the audit report and README.
- Verification: Both new regression tests failed against the original app and passed after the fix. Fresh-clone CI passed all commands, including 65 unit tests, the seed eval and 8 Playwright tests. npm reported four moderate advisories.
- Commit: `cc21e4d`
- Why this model/effort: Safety-critical freshness logic and regression tests, so Sol at High.
- Retro: The freshness interval required an explicit product decision. The user chose 30 calendar days. Case deletion remained open because safe handling of multiple tabs and pending jobs exceeded the one-day scope.

### S-036 · 2026-12-25 · UNKNOWN · stage:ship

- Branch: `stage/ship/final-check`
- Mode: UNKNOWN
- Model / effort: `UNKNOWN / UNKNOWN`
- Skills: `$evidence-logger`
- Outcome: Reconciled the Evidence Pack and README with final verification results, corrected session and capability classifications, and fixed qualified skill-name parsing.
- Verification: Fresh-clone CI passed with 65 unit tests, 8 Playwright tests and 100% exact match across the eight seed-eval fields. Both evidence scripts passed. All 35 recorded sessions, stage assignments, model/effort tables and mode counts matched. Post-commit integrity check passed against 99 commits with the documented exception. `git diff --check` passed.
- Commit: `f528917`
- Why this model/effort: UNKNOWN
- Retro: The final check caught outdated statistics, incorrect session classifications, a truncated skill name, outdated evaluation attribution and a README completeness claim exceeding what the integrity script verifies.

### S-037 · 2026-12-26 · P19 and rule re-verification · stage:understand

- Branch: `stage/understand/reverify-rules`
- Mode: standard for the two interactive P19 runs. Rule re-verification mode UNKNOWN.
- Model / effort: `gpt-6.2-sol / Medium` and `gpt-6.2-sol / High` for P19, confirmed by `/status`. Rule re-verification used `gpt-6.2-sol / UNKNOWN`.
- Skills: `$source-verifier`, `$evidence-logger`
- Outcome: Ran the same extraction CLI task twice in separate worktrees at `40cf34b`. Recorded the comparison in `docs/evidence/ab-experiment.md` and linked it from the Evidence Pack. Refreshed 29 verification dates, marked GH-13 review-pending and updated the helpline provenance test. Pushed both commits and closed redundant PR #26.
- Verification: Medium took 1m 9s with +64 −4 lines. High took 1m 23s with +59 −4. Both passed 10 regression tests, 10 independent CLI checks and all eight seed-eval fields. Both diffs were acceptable. The rule recheck matched 29 of 30 excerpts. Validation reported 74 rules, 30 verified and 44 unverified. Lint, typecheck, build, 65 unit tests, 8 Playwright tests and the seed eval passed. After committing, log integrity passed against 106 commits with the documented `2fde12e` exception.
- Commits: `a8e5537`, `1c32625`
- Why this model/effort: P19 required the same task at Medium and High. Medium finished 14 seconds sooner and printed the complete usage syntax. Rule re-verification rationale UNKNOWN.
- Retro: Both worktrees needed Vitest’s runner loader after a write restriction on shared dependencies. The public MyUPI FAQ lacked the earlier fake-seller instruction, so GH-13 retained its 4 December verification date pending confirmation.

### S-038 · 2026-12-26 · PS-01 · stage:review

- Branch: `stage/review/ps-01-case-deletion`
- Mode: standard
- Model / effort: `gpt-6.2-sol / UNKNOWN`
- Skills: `$evidence-logger`
- Outcome: Implemented confirmed case deletion, cross-tab cleanup and stale-job cancellation. Updated the audit and README. Merged PR #28 and pulled `main`.
- Verification: Seven tests failed on the baseline at the missing deletion action. All eight PS-01 tests passed after implementation. Fresh-clone CI passed with 68 unit tests and 16 browser tests. GitHub CI and Pages passed. Live offline reload showed an empty case with the dial link available.
- Commits: `82cfd5f`, `5b54061`, merge `9b09ebe`
- Why this model/effort: UNKNOWN
- Retro: The first implementation missed focus restoration and the explanation for a stale confirmation. I fixed both and corrected a test that counted originals across two cases.

### S-039 · 2026-12-26 · Evidence Pack refresh · stage:ship

- Branch: `main`
- Mode: standard
- Model / effort: `gpt-6.2-sol / UNKNOWN`
- Skills: `$evidence-logger`
- Outcome: Updated the Evidence Pack through S-038 and exported the four-page PDF.
- Verification: All 38 sessions matched the log and statistics script. Integrity passed across 114 commits with the documented exception. GitHub matched the local file.
- Commit: `12bee51`
- Why this model/effort: UNKNOWN
- Retro: PDF text extraction split a phrase across lines. I normalized whitespace and verified the text against the rendered pages.

### S-040 · 2026-12-26 · Evidence Pack and chat records · stage:ship

- Branch: `main`
- Mode: standard
- Model / effort: `gpt-6.2-sol / High` (thread settings at capture)
- Skills: `$evidence-logger`
- Outcome: Appended and synced S-039. Updated the Evidence Pack through S-039, exported the PDF and prepared a private local chat record.
- Verification: Integrity passed across 116 commits with the documented exception. The pack and statistics matched all 39 entries through S-039. Verified every PDF session link and counted 181 chat turns.
- Commits: `41fe508` for S-039 and `35fda8d` for the Evidence Pack.
- Why this model/effort: UNKNOWN
- Retro: The first PDF wrapped an UNKNOWN label across two lines. I widened the mode column and checked the session links again.

### S-041 · 2026-12-26 · Final Evidence Pack PDF · stage:ship

- Branch: `main`
- Mode: standard
- Model / effort: `UNKNOWN / UNKNOWN`
- Skills: `$evidence-logger`, PDF
- Outcome: Updated `docs/evidence/EVIDENCE_PACK.md` through S-040 and exported the five-page PDF. Kept the private chat record local.
- Verification: All 40 session rows and aggregate counts matched LOG.md and pack-stats. All 40 PDF links pointed to the correct log headings. Integrity passed across 117 commits with the documented exception.
- Commit: `ca78e36` for the Evidence Pack through S-040.
- Why this model/effort: UNKNOWN
- Retro: The first verification command failed on quoting. I corrected it and reran every check successfully.
