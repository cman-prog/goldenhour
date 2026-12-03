# CODEX_PLAYBOOK.md

27 prompts, in order. Each one says the **stage**, **mode**, **model + effort**, **skills**, the copy-paste **prompt**, and what "done" means.

**Rule of the playbook:** one prompt = one session = one branch = one PR = one log entry. The log entry (`$evidence-logger`) records what actually happened, including a different model or effort than planned. The plan below is a plan, not a record.

## 1. Setup (Day 1)

1. `codex --version`: at least 0.128.0 for `/goal`, at least 0.159.0 for Terra (`codex -m gpt-6.1-terra`).
2. `codex features enable goals` (or `[features] goals = true` in `config.toml`).
3. Copy `.codex/config.toml` from this kit and trust the project. Config key names drift between releases, so check them against the current config reference.
4. In Codex run `/skills` and confirm all four project skills load from `.agents/skills/`.
5. In `/model`, note which models and efforts your plan offers. If one is missing, substitute and log the substitution.

## 2. Model and effort policy

| Model | Use it for | Used in |
|---|---|---|
| `gpt-6.2-astra` | Hardest, safety-critical reasoning: hazard analysis, architecture and threat model, security/privacy audit, independent final review | P03, P04, P21, P26 |
| `gpt-6.2-sol` | Everyday engineering: implementation, tests, refactors, CI | P01, P02, P05, P07, P09 to P14, P16, P17, P19, P20, P22 to P25 |
| `gpt-6.1-terra` | Reading screenshots and visual QA | P18 |
| `gpt-6-luna` | Clear, repeatable, high-volume work: translation drafts, test-case generation, structured summaries (start at High, per OpenAI's guidance) | P06, P08, P15, P27 |

**Effort rules** (labels: Light/Low · Medium · High · Extra High · Max · Ultra; check the picker for what your model offers)

1. Default is Sol · Medium. Raise effort only for a stated reason (ambiguity, many files, safety impact). Write the reason in the log.
2. Two failed iterations at the current effort → raise one level, log why. If a mechanical task is accepted on the first try at High, try lower next time.
3. Max and Ultra are rare. Ultra only when work splits into independent parts (P22). Max is reserved for a single Astra run if Extra High clearly was not enough, and only if you can say what it fixed.
4. Judge by accepted work, not cheapest turn: record whether you accepted the diff, how many iterations it took, and the `/status` usage.
5. P19 is a real A/B experiment. Log the result whichever way it goes.
6. If a planned model is unavailable on your plan, use the closest one (for example Sol · Extra High instead of Astra), and log it as a substitution.

## 3. Mode cheat sheet

| Mode | How | When |
|---|---|---|
| Plan | `/plan` or Shift+Tab | Unclear scope, many files, ADR-level decisions. Agree the plan, then switch back to implement. |
| Goal | `/goal <contract>` | Clear finish line, uncertain path. Six parts: outcome, verification surface, constraints, boundaries, iteration policy, blocked stop condition. Manage with `/goal pause`, `/goal resume`, `/goal clear`. |
| Standard | normal prompt | One-off edits and bounded tasks |
| Review | `/review` | Before every merge: review against base branch `main` |
| Exec | `codex exec -m <model> "<prompt>"` | Non-interactive runs in scripts and CI |
| Ultra | effort = Ultra | Independent parallel parts, via subagents |
| Skills | `$skill-name` or `/skills` | See AGENTS.md section 9 |

## 4. Prompts

### WEEK 1

#### P01 · Source inventory and claim ledger
Stage: Understand · Mode: Goal · Model: Sol · Effort: High · Skills: `$source-verifier` · Branch: `stage/understand/claim-ledger`
Why this setup: research with an auditable end product; a goal keeps it iterating until each claim is sourced or marked unverified.
Before running: create `docs/research/seed-sources.md` listing the official pages you want checked (cybercrime.gov.in and its help pages, MHA/I4C advisories, RBI and NPCI pages, your own bank's fraud-reporting page).
```text
/goal Produce docs/research/claim-ledger.md: every factual claim GoldenHour will rely on (helpline number and hours, portal URL and complaint categories, reporting-window or "golden hour" guidance, bank dispute steps, the details a 1930 operator asks for), each mapped to a primary official source, verified by a fetched excerpt (max 200 chars) and a verified_on date per row. Use only the URLs in docs/research/seed-sources.md and pages they link to on gov.in, nic.in, rbi.org.in, npci.org.in or the bank's own domain; use $source-verifier. Between iterations, take the unverified claim that matters most to the first-hour flow. Never fill a claim from memory: if no primary source is found, mark it UNVERIFIED and say what would resolve it. If web access is unavailable, stop and tell me which pages to paste into docs/research/sources/.
```
Done when: every row has a source or an explicit UNVERIFIED; you opened at least the top 10 sources yourself.

#### P02 · Scam taxonomy and victim journey
Stage: Understand · Mode: Plan, then Standard · Model: Sol · Effort: High · Branch: `stage/understand/taxonomy`
Why: the scope question benefits from clarifying questions before writing.
```text
/plan Plan two documents. (1) docs/research/taxonomy.md: a taxonomy of online financial fraud types relevant to Indian victims (fake investment platforms, digital-arrest impersonation, UPI collect/QR tricks, remote-access apps, fake customer care, KYC/SIM pretexts; list sextortion as out of scope with a pointer to the official track). For each: script stages, what the victim sees, what evidence exists (screens, call logs, chats, receipts), and the money-movement pattern. (2) docs/research/journey.md: the first 60 minutes to day 7, with decisions, emotional state, and failure points. Use only claims in docs/research/claim-ledger.md for facts and mark every assumption. Ask me clarifying questions first.
```
After the plan is agreed: "Implement the plan." Done when: both docs exist, assumptions are labelled.

#### P03 · Requirements and hazard analysis
Stage: Understand · Mode: Plan · Model: Astra · Effort: High · Branch: `stage/understand/requirements`
Why: wrong output here can hurt a panicked user, so this is where deeper reasoning pays.
```text
/plan Using the taxonomy, journey and AGENTS.md, write docs/requirements.md: numbered functional (FR-) and non-functional (NFR-) requirements, each with a testable acceptance criterion and a test type (unit, eval, e2e, manual). Then write docs/hazards.md with at least 15 ways GoldenHour could harm a panicked user (wrong number shown, stale rule, advising deletion of evidence, leaking screenshots, false reassurance in prevention mode, mistranslated 1930 instruction, and so on), each with severity, mitigation, and the requirement and test that cover it. No code. Ask me clarifying questions first, and challenge any hard rule in AGENTS.md you think is wrong.
```
Done when: every hard rule is traced to a hazard or requirement, and you have read the hazard log end to end.

#### P04 · Architecture, ADRs, threat model
Stage: Plan · Mode: Plan · Model: Astra · Effort: High · Branch: `stage/plan/architecture`
```text
/plan Propose the architecture for GoldenHour following AGENTS.md. Produce docs/adr/ files for: stack, storage, OCR strategy, optional LLM adapter and its redaction, i18n, evidence-pack hashing format, hosting. For each: decision, alternatives, why rejected. Also produce the data model, a privacy threat model (assets, trust boundaries, threats, mitigations), module boundaries, a test strategy mapped to FR/NFR ids, and an implementation order. Challenge any default in AGENTS.md section 4 you think is wrong. Documents only, no code.
```
Done when: ADRs exist and AGENTS.md section 4 is updated to match accepted decisions.

#### P05 · Scaffold, CI, guardrails
Stage: Plan · Mode: Goal · Model: Sol · Effort: Medium · Branch: `stage/plan/scaffold`
```text
/goal A fresh clone installs, builds, and passes lint, typecheck, unit tests and a placeholder Playwright smoke test in GitHub Actions, verified by a green CI run and by the commands in AGENTS.md section 5 updated to match reality. Use the stack from docs/adr; no feature code; PWA manifest and service-worker stubs only; do not run /init (AGENTS.md already exists, reconcile it instead). Between iterations, fix the first failing check. If CI cannot run yet (no remote), run every command locally and list what I must verify after pushing. Stop after the scaffold.
```
Done when: CI green on `main`.

#### P06 · Skills tuning and trigger tests
Stage: Plan · Mode: Standard · Model: Luna · Effort: High · Skills: `$skill-creator` · Branch: `stage/plan/skills`
```text
Review the four skills in .agents/skills. For each: tighten the description so it triggers on the right tasks, write 3 should-trigger and 3 should-not-trigger sample prompts in references/trigger-tests.md, and check with /skills in a fresh session that it loads. Do not change behaviour. Report any mismatch between description and behaviour.
```
Done when: trigger tests exist and each skill was invoked once for real (log it).

#### P07 · UX flows and English copy
Stage: Design · Mode: Plan, then Standard · Model: Sol · Effort: Medium · Branch: `stage/design/flows`
```text
/plan Design the first-60-minutes flow for a panicked user on a low-end Android phone, offline, in three languages. Produce docs/design/flows.md (screen list, transitions, empty and error states) and i18n/en.json for every screen. Constraints: one primary action per screen; nothing asks for data it does not need; every safety message at most 12 words; "Call 1930" reachable within 2 taps of launch (read the number from the rules loader, not the copy). Ask me clarifying questions first.
```
Done when: you can walk the flow on paper and count the taps.

#### P08 · Hindi and Kannada draft strings
Stage: Design · Mode: Standard · Model: Luna · Effort: High · Branch: `stage/design/i18n-drafts`
```text
Translate i18n/en.json to i18n/hi.json and i18n/kn.json. Keep proper nouns and numbers (1930, NCRP, UPI) as is. Create i18n/review-status.json marking every string needs_native_review: true. Flag any string where you are unsure of register or terminology, and list the 15 most safety-critical strings first so a human can review them.
```
Done when: a fluent speaker has been asked to review the top 15 (record who and when, in the log).

### WEEK 2

#### P09 · Rules engine
Stage: Build · Mode: Goal · Model: Sol · Effort: High · Skills: `$source-verifier` · Branch: `stage/build/rules`
```text
/goal Implement data/rules/*.json with a schema, a loader, and `npm run verify-rules`, so that no helpline number, URL, window or procedural step appears in src/ except via the loader, verified by (1) unit tests, (2) verify-rules failing on any entry lacking source_url, source_excerpt, verified_on or status, (3) a lint rule or test that scans src/ and i18n/ for hard-coded 1930, cybercrime.gov.in and phone-like patterns outside the loader. Preserve: all tests green; entries come only from docs/research/claim-ledger.md. Between iterations, fix the most important failing test. If a fact cannot be sourced, keep status unverified and make the UI fall back to an official link.
```

#### P10 · Extraction pipeline and eval baseline
Stage: Build · Mode: Goal · Model: Sol · Effort: High (escalate to Astra only after two failed iterations, and log it) · Skills: `$synthetic-case-forge` · Branch: `stage/build/extraction`
Before the goal: "Use $synthetic-case-forge to create 10 seed cases in evals/seed/." Then:
```text
/goal Implement extraction (lazy-loaded Tesseract.js OCR plus deterministic parsers) for UTR/reference number, amount, date-time, beneficiary UPI ID / account / IFSC, phone numbers and URLs from payment screenshots and pasted chat text, verified by `npm run test:eval` over evals/seed with per-field exact-match reported; write the measured baseline to evals/thresholds.json and only ratchet it upward afterwards. Preserve: no network calls during extraction (a test asserts it); every field returns value, confidence and source span; low confidence goes to a confirmation UI (HR-8). Between iterations, look at the worst-failing field and fix the parser, not the test. If OCR accuracy is the bottleneck, report the numbers and the options rather than tuning thresholds.
```

#### P11 · Intake and Call-Ready screen
Stage: Build · Mode: Standard · Model: Sol · Effort: Medium · Branch: `stage/build/call-ready`
```text
Implement the intake flow and the Call-Ready screen per docs/design/flows.md: upload or capture screenshots → extraction → confirm/edit fields → Call-Ready screen showing the fields in the order a 1930 operator asks (order from the rules data) with copy buttons and a prominent tel: link from the rules loader. Persist the case in IndexedDB. Tests: component tests and one Playwright flow using a synthetic screenshot fixture. Meet the contrast and tap-target rules in AGENTS.md; no further styling polish yet.
```

#### P12 · Evidence pack
Stage: Build · Mode: Goal · Model: Sol · Effort: High · Branch: `stage/build/evidence-pack`
```text
/goal Export an evidence pack zip containing the original files, extracted-fields.json, timeline.md and manifest.json (SHA-256 per file and capture timestamps), verified by tests that (a) changing any file makes `npm run verify-pack <zip>` fail, (b) export works offline, (c) export makes no network calls. Preserve: originals are never modified or re-encoded; the format is documented in docs/evidence-pack-format.md; no UI or doc claims legal admissibility. Between iterations, fix the first failing test. If blocked, report what you tried and what you need.
```

#### P13 · Drafts and follow-up tracker
Stage: Build · Mode: Standard · Model: Sol · Effort: Medium · Branch: `stage/build/drafts-tracker`
```text
Implement (1) draft generators from templates and confirmed case fields: portal field sheet, bank dispute email, police complaint, each carrying "Draft — review before sending" (HR-5) and never auto-filled from low-confidence fields (HR-8); (2) a follow-up tracker storing acknowledgement numbers and the next escalation step from the rules data, with .ics reminder export. Deterministic templates only; no LLM. Add unit tests including must_not_say checks on every template.
```

#### P14 · Prevention mode
Stage: Build · Mode: Goal · Model: Sol · Effort: High · Branch: `stage/build/prevention`
```text
/goal Implement the "Is this real?" check: rule-based red-flag detection on pasted text (authority impersonation, urgency, secrecy or isolation demands, "safe account" transfers, remote-access install requests, and others from docs/research/taxonomy.md) returning high-risk / unclear / no-red-flags with the matched flags and a fixed safe script, verified by evals on labelled cases: scam-case recall at or above the measured baseline, and benign cases not flagged high-risk. Preserve: never outputs "safe" (HR-6); output never tells the user to send money or share codes (HR-1, must_not_say test); no LLM call. Between iterations, inspect the worst false negative and the worst false positive. If recall and false-positive rate conflict, report the trade-off instead of picking silently.
```

### WEEK 3

#### P15 · Synthetic case forge
Stage: Test · Mode: Standard · Model: Luna · Effort: High · Skills: `$synthetic-case-forge` · Branch: `stage/test/cases`
```text
Use $synthetic-case-forge to extend evals/cases to at least 60 cases across scam types, English/Hindi/mixed text, and noise levels (clean, noisy, adversarial), including at least 15 benign cases. Follow the skill's distribution and fake-identifier rules. Produce evals/DISTRIBUTION.md with the actual counts.
```
Done when: you spot-checked at least 10% of cases by hand and recorded it in `evals/REVIEWED.md`.

#### P16 · Eval gate in CI
Stage: Test · Mode: Goal · Model: Sol · Effort: High · Branch: `stage/test/eval-gate`
```text
/goal CI fails when any eval metric drops below evals/thresholds.json or any must_not_say violation occurs, verified by a deliberately broken branch (revert a parser fix) that turns CI red and a revert that turns it green; publish the results as a CI artifact and in the job summary. Preserve: thresholds only ratchet upward through a PR with a justification. Between iterations, fix the first failing step. If a metric is flaky, report the variance instead of loosening it.
```
Done when: the red run and the green run are both linked in the log.

#### P17 · E2E, latency, accessibility, zero-network
Stage: Test · Mode: Goal · Model: Sol · Effort: Medium · Branch: `stage/test/e2e`
```text
/goal Playwright e2e covers the full flow on a 360x640 viewport with CPU and network throttling, asserting: Call-Ready is reachable in at most 2 taps from launch; time from file selected to call-ready fields visible is measured and written to evals/results/latency.json; axe-core reports no serious or critical violations on every screen in en, hi and kn; zero external network requests in default mode. Set the latency threshold from the measured baseline, not a guess. If a check cannot pass, report the failing screens and options.
```

#### P18 · Visual QA
Stage: Test · Mode: Standard · Model: Terra · Effort: Medium · Branch: `stage/test/visual-qa`
```text
Using Playwright, capture screenshots of every screen in en, hi and kn at 360x640 into artifacts/visual/. Review each for truncated text, low contrast, unreadable Devanagari or Kannada glyphs, tap targets smaller than 48 px, and whether "Call 1930" is the most prominent action in a panic state. List issues by severity with the screenshot filename, and flag anything you cannot read confidently. Do not fix yet.
```
Then a second session (Sol · Medium) fixes the issues. Log both.

#### P19 · Effort A/B experiment
Stage: Test · Mode: Standard ×2 · Model: Sol · Effort: Medium vs High · Branch: two git worktrees
Procedure (done by you, not by Codex): pick one bounded real task, for example fixing the worst-failing extraction field from the latest eval results. Create two worktrees from the same commit. Run the same prompt text with Sol · Medium in one and Sol · High in the other. Record time, `/status` usage, tests passed, diff size, and whether you would accept the diff. Write the result in `docs/evidence/ab-experiment.md` and the log, whichever way it goes. Do not choose the winner in advance.

#### P20 · Per-PR review (standing)
Stage: Review · Mode: Review · Model: Sol · Effort: High · Branch: every PR
In `/review`, choose the base-branch option (`main`) and, if custom instructions are offered, use:
```text
Review for: advice that could cause financial loss or violate HR-1; privacy leaks or network calls in default mode; facts hard-coded outside the rules loader (HR-2); tests that assert nothing or were loosened to pass; missing error and low-confidence states; changes that lower evals/thresholds.json.
```
Log each review: findings you accepted, findings you rejected and why.

#### P21 · Privacy and safety audit
Stage: Review · Mode: Plan, then Goal · Model: Astra · Effort: Extra High · Skills: `$privacy-safety-audit` · Branch: `stage/review/audit`
```text
/plan Use $privacy-safety-audit to audit GoldenHour end to end. Produce docs/audit/privacy-safety-audit.md: data-flow inventory, storage inventory (IndexedDB, caches, service worker), export contents, third-party requests, CSP, dependency audit, prompt-injection surface of the optional LLM adapter, prohibited-advice scan across all templates and languages. For each finding give severity, evidence (file and line or a failing test), and a proposed fix. No code changes in this step. Ask me what is out of scope before starting.
```
Then, after you approve the plan:
```text
/goal Close every critical and high finding in docs/audit/privacy-safety-audit.md, verified by a test or reproducible check per finding, with the audit table updated to show the evidence. Preserve: all existing tests and evals green. Between iterations, take the highest-severity open finding. If a finding cannot be fixed within the project's constraints, document the residual risk and what would be needed.
```
Done when: no critical or high finding is open without a test or a written residual-risk note.

#### P22 · Cross-cutting sweep (optional)
Stage: Review · Mode: Ultra · Model: Sol · Effort: Ultra · Branch: `stage/review/sweep`
Why: independent per-screen work is where subagents help. Skip if your plan lacks headroom.
```text
For each screen in docs/design/flows.md, work in parallel: check a11y, i18n key coverage in en/hi/kn, empty and error states, and copy against docs/hazards.md. Each part reports findings and fixes only its own screen's files. Merge the results, run the full test suite and evals, and report anything that failed.
```

### WEEK 4

#### P23 · Deploy, README, demo mode
Stage: Ship · Mode: Standard · Model: Sol · Effort: Medium · Branch: `stage/ship/deploy`
```text
Set up static deployment with the PWA working offline after first load, a Lighthouse CI check with budgets taken from measured numbers, and a demo mode that loads synthetic cases so a visitor can try the flow without real data. Write README.md: the problem with sourced figures (link the claim ledger), what GoldenHour does and does not do, privacy model, how it differs from existing efforts, how to run the evals. No claims that cannot be traced to the claim ledger or a measured result.
```

#### P24 · Source-watch automation
Stage: Automate · Mode: Goal, then Exec in CI · Model: Sol · Effort: Medium · Branch: `stage/automate/source-watch`
```text
/goal A scheduled workflow fetches every page in data/sources.json, compares it with the stored excerpt hash, and on any change opens an issue with the diff; a second step runs `codex exec -m gpt-6.2-sol` with $source-verifier to propose a draft PR updating data/rules, which a human reviews. Verified by a test using a mocked changed page, and a documented dry run. Preserve: nothing merges without human review; the workflow never edits verified_on without re-fetching. If CI credentials for Codex are not available, implement the detection and issue step in CI and document how to run the exec step locally, and say so.
```
Done when: a dry run exists as a linked workflow run or a log.

#### P25 · Nightly eval regression
Stage: Automate · Mode: Standard · Model: Sol · Effort: Low · Branch: `stage/automate/nightly`
```text
Add a nightly workflow that runs the full evals and e2e suite on main, publishes results as an artifact, and opens an issue if any threshold is missed. Optional, only if available on your plan: add a Codex autofix step that proposes a PR for review. Keep it small and boring.
```

#### P26 · Independent final review
Stage: Review · Mode: Review via custom subagent · Model: Astra · Effort: High · Branch: `stage/review/final`
```text
Read the current Codex subagents documentation, then create a read-only reviewer custom agent pinned to Astra at High effort whose instructions are: review the release candidate against AGENTS.md, docs/hazards.md and the privacy-audit checklist, and report findings with evidence. Do not change code. Run it on the release candidate and give me the findings table.
```
Fix accepted findings in separate commits and log what you rejected.

#### P27 · Evidence Pack and integrity check
Stage: Automate/package · Mode: Standard · Model: Luna · Effort: High · Skills: `$evidence-logger` · Branch: `stage/automate/pack`
```text
Create scripts/pack-stats and scripts/check-log-integrity. check-log-integrity must fail if any commit SHA in docs/evidence/LOG.md is missing from git history or dated after the latest commit. pack-stats computes, from LOG.md only, the stage coverage matrix, the model/effort usage table, and the modes and skills used. Then assemble docs/evidence/EVIDENCE_PACK.md from those outputs plus the A/B result, 3 to 5 retros, links to CI runs and eval results, and a limitations section. Every number must come from the scripts. List any gaps honestly; do not smooth them over.
```
Done when: the integrity script passes and you read every row yourself.

## 5. Session close routine (every prompt)

1. Run the verification commands named in the prompt and in AGENTS.md. Keep the output.
2. `/status`: note the model, effort and usage.
3. Commit with a stage tag, open the PR, run `/review` (P20), merge.
4. Invoke `$evidence-logger`. Confirm model, effort, outcome and commit SHAs. Add one honest retro line: what went wrong and what you changed.
5. Append only. Never edit or backfill earlier entries.

## 6. Planned spread (a plan, not a record)

| Mode | Prompts |
|---|---|
| Plan | P02, P03, P04, P07, P21 |
| Goal | P01, P05, P09, P10, P12, P14, P16, P17, P21 (fix step), P24 |
| Standard | P06, P08, P11, P13, P15, P18, P19, P23, P25, P27 |
| Review | P20, P26 |
| Exec | P24 (CI step) |
| Ultra | P22 |

Your real distribution will differ. The log is what counts, and the Evidence Pack computes it from the log.
