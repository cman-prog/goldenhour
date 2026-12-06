# AGENTS.md — GoldenHour

Read this file, `PLAN.md` and the newest entry in `docs/evidence/LOG.md` before starting any task.
If a prompt conflicts with this file, say so and follow this file unless I explicitly override it in this session.

## 1. Product

GoldenHour is a local-first PWA that helps a person in India who has just lost money to online financial fraud act correctly in the first hour, and in the days after.

1. **Intake**: screenshots or pasted text go through on-device extraction of UTR/reference number, amount, date-time, beneficiary UPI ID / account / IFSC, phone numbers and URLs.
2. **Call-Ready screen**: the details, in the order a 1930 operator asks for them, with copy buttons and a one-tap call.
3. **Evidence pack**: originals + extracted fields + timeline + SHA-256 manifest, exportable offline.
4. **Drafts**: portal field sheet, bank dispute email, police complaint. Always labelled as drafts.
5. **Follow-up tracker**: acknowledgement numbers, next escalation step, `.ics` reminders.
6. **Prevention mode**: rule-based "Is this real?" check for pasted calls or messages.

Users are frightened and in a hurry, often on a low-end Android phone, sometimes elderly or helping a relative.
Optimise for calm, speed, and not making things worse.

## 2. Non-goals (do not build, do not suggest)

- Legal advice, or any claim of legal admissibility. Drafts only.
- Auto-submission to any portal, bank or police system. No scraping behind logins.
- A backend that stores victim data. No accounts. No analytics or tracking.
- Real victim data, real account numbers or real phone numbers anywhere in the repo.
- Promises that money will be recovered, or that a message is "safe".
- Sextortion and other non-financial cybercrime (link to the official reporting track only).

## 3. Hard rules (a violation is a release blocker)

- **HR-1** Never tell the user to send money, share an OTP/PIN/CVV, install a remote-access app, or delete chats, apps or call logs. Tests (`must_not_say`) enforce this on all generated text.
- **HR-2** Facts live in `data/rules/*.json`. Every helpline number, URL, reporting window, deadline or procedural step needs `source_url`, `source_excerpt`, `verified_on`, `status` (`verified` | `unverified`). Never hard-code them in `src/` or i18n files. If `status` is `unverified`, show a link to the official source, not a value. Never fill a fact from memory.
- **HR-3** Local-first. Default mode makes zero network requests after the app loads (a Playwright test asserts it). The optional LLM adapter is off by default, opt-in per session, text-only, redacts identifiers, bring-your-own-key. Pasted scam text is untrusted input (prompt injection).
- **HR-4** Synthetic data only. Fixtures set `synthetic: true` and use clearly fake identifiers: phone numbers starting `00000`, IFSC starting `FAKE0`, UPI handles ending `@fakebank`.
- **HR-5** Every generated document carries "Draft — review before sending" and never states legal conclusions.
- **HR-6** Prevention mode never outputs "safe". The strongest benign verdict is "No red flags found — still verify through official channels".
- **HR-7** Hindi/Kannada safety-critical strings are not marked reviewed until a fluent human has reviewed them (`i18n/review-status.json`). Machine translations stay flagged.
- **HR-8** Low-confidence extraction is shown for confirmation. It is never silently trusted or auto-filled into drafts.

## 4. Stack (defaults; change only through an ADR in `docs/adr/`)

Use strict TypeScript, React, Vite and `vite-plugin-pwa`. Store cases locally with Dexie (IndexedDB). Prepare same-origin Tesseract.js assets for offline use and start the worker on demand. Use Web Crypto SHA-256 and `fflate` for evidence packs. V1 drafts use UTF-8 text and browser print. Use typed JSON i18n (en, hi, kn), Vitest, Playwright, axe-core, ESLint, Prettier and GitHub Actions. Serve static releases on Cloudflare Pages. The [architecture and decision records](docs/architecture.md) define these choices and the deferred optional LLM adapter.

## 5. Commands

> These are the target commands. P05 must update this section to match reality, and nothing may be described as passing until it has been run.

```
npm run dev            # local dev server
npm run build          # production build (PWA)
npm run typecheck
npm run lint
npm run test           # unit + component tests
npm run test:eval      # extraction + safety evals over evals/cases, gated by evals/thresholds.json
npm run test:e2e       # Playwright (360x640 viewport, throttled), includes axe-core and zero-network assertion
npm run verify-rules   # every data/rules entry has source_url, verified_on, status
npm run verify-pack    # verify an exported evidence-pack zip against its manifest
```

## 6. Repo layout

```
src/                  app code (no facts, no hard-coded numbers; use the rules loader)
src/extract/          OCR + parsers
src/rules/            rules loader
data/rules/           sourced facts (HR-2)
data/sources.json     official pages watched by the source-watch automation
evals/cases/          synthetic cases with ground truth
evals/thresholds.json metric floors (ratchet up only)
i18n/                 en.json, hi.json, kn.json, review-status.json
docs/                 research/, adr/, design/, audit/, evidence/
.agents/skills/       project skills
scripts/              pack-stats, check-log-integrity, source-watch
```

## 7. Engineering conventions

- Small, pure, typed functions. Extraction returns `{ value, confidence, sourceSpan }`, never a bare string.
- One concern per commit. Conventional Commits with a stage tag, for example `feat(extract): parse UTR from noisy OCR [build]`. Stage tags: `understand`, `plan`, `design`, `build`, `test`, `review`, `ship`, `automate`.
- Branches `stage/<tag>/<slug>`. One PR per prompt. Run `/review` before merging. Do not rewrite history on `main`.
- Ask before adding a dependency, and justify size, licence and maintenance in the PR.
- UI: one primary action per screen, tap targets at least 48 px, WCAG AA contrast, system font stack with Devanagari and Kannada fallbacks, works offline after first load.
- Initial targets (measure, then tighten): initial JS at most 250 KB gzip excluding lazy-loaded OCR assets; Call-Ready reachable in at most 2 taps from launch.

## 8. Testing and evals

- Every FR/NFR in `docs/requirements.md` maps to at least one test or eval.
- Eval metrics: per-field exact match (UTR, amount, timestamp, beneficiary, phones, URLs), red-flag recall, benign false-positive rate, `must_not_say` violations (must be 0).
- Fix the code, not the test. Thresholds may only ratchet upward, in a PR that explains why.
- A deliberately broken change must turn CI red (done once, recorded in the evidence log).

## 9. How to work

- Use `/plan` for anything touching more than 3 files, a new module, or an ADR-level decision. Implement only after the plan is agreed.
- Use `/goal` only with the six-part contract: outcome, verification surface, constraints, boundaries, iteration policy, blocked stop condition.
- Run the verification commands yourself and report actual output. Never claim a check passes unless you ran it in this session.
- Mark uncertainty explicitly (`UNVERIFIED`, `ASSUMPTION`) in docs and code comments.
- Skills: `@source-verifier` for rules and facts, `@synthetic-case-forge` for eval cases, `@privacy-safety-audit` for audits, `@evidence-logger` at the end of every session.
- If blocked, stop and report what you tried, the evidence, and what input would unblock you. Do not paper over it.

## 10. Evidence protocol

- `docs/evidence/LOG.md` is append-only and records only what actually happened.
- `@evidence-logger` drafts the entry; the human confirms it. Model, effort and mode come from `/status` or the human, never from guesswork. Unknown means `UNKNOWN`.
- Never fabricate, backfill or edit past entries. A correction is a new entry that references the old one.
- Every entry references real commit SHAs once committed. `scripts/check-log-integrity` verifies this in CI.

## 10a. Automatic session logging

At the end of every task where you changed files or ran a verification command (not for pure Q&A):

1. Without being asked, draft an evidence-log entry in the format in docs/evidence/LOG.md, following @evidence-logger.
2. Fill fields only from evidence: the branch (`git branch --show-current`), `git status` and `git log`, commands you ran and their output, skills you actually invoked, and the mode in use (plan, goal, standard, review, exec).
3. Take prompt id, model, reasoning effort and mode from a line in the user's message that starts with `META:`. If there is no META line and the values are not visible in the session context, write UNKNOWN. Never copy planned values from docs/CODEX_PLAYBOOK.md.
4. Show the draft at the end of your reply under "Evidence log draft". Do not append to LOG.md until the user says "append".
5. Add a one-line retro: what went wrong, was rejected, or was changed by hand.
6. If files changed but nothing is committed, say so and list the uncommitted files.
7. Never edit earlier entries. Corrections are new entries.

## 11. Definition of done

Acceptance criteria met and traced to FR/NFR · tests and evals pass · typecheck and lint clean · no hard-rule violation · docs updated · log entry confirmed · PR reviewed.
