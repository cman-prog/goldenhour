# PLAN.md — GoldenHour (Build with Codex)

**Goal:** a live, solo-built GoldenHour PWA plus a public repo and an Evidence Pack that honestly shows all eight lifecycle stages, with deliberate model/effort choices.
**Window:** the contest started 29 Nov 2026. **Deadline assumed: 28 Dec 2026** (confirm the exact cut-off time and timezone on the submission form). This plan's Day 1 = 3 Dec. Target submission: **26 Dec**, which leaves 27 to 28 Dec as buffer only.
**Assumption:** about 10 to 12 focused hours per week. If you have less, use the cut list (section 6).

## 1. Gate 0: status

- [x] **Eligibility:** confirmed at the workshop.
- [ ] **Stage names:** the official eight names are not available to you. The access page names only the first ("Understand") and the last ("Automate"). The middle six in section 3 are working names. In the Evidence Pack, say plainly that these are your working stage names and map them onto Understand → Automate. Judges care that every stage has real artifacts and commits, not that the names match exactly.
- [ ] **Tooling (desktop app):** `/goal` appears in the composer (if not, add `[features] goals = true` to `~/.codex/config.toml` and restart). `$` lists the four project skills. The model control shows Astra, Sol, Terra and Luna. `/status` shows usage limits.
- [ ] **Repo:** unzip this kit, `git init`, commit it as the first commit, push to a public repo.
- [ ] **CLI for Week 4:** `npm install -g @openai/codex@latest` (needed for `codex exec` in P24 and P25 only).

## 2. How the score is earned

| Criterion (weight) | What we show | Where it lives |
|---|---|---|
| Lifecycle coverage and depth (30) | Real artifacts and commits for every stage, tagged `[stage]` | git history, `docs/`, LOG.md |
| Codex capability use and fit (25) | AGENTS.md, plan mode, goal mode, skills, `/review`, subagents, `codex exec` automation, each used where it fits | Playbook modes column, LOG.md |
| Model and effort discipline (20) | A written policy, a reason per session, escalation and de-escalation actually logged, one A/B experiment | `docs/evidence/`, P19 |
| Working result and craft (15) | Live URL, evals gated in CI, e2e and a11y, privacy audit | CI, `evals/`, `docs/audit/` |
| Problem and originality (10) | Claim ledger with sources, honest comparison to existing efforts (for example Hyderabad C-Mitra) | `docs/research/`, README |

Most of the score is process. It only counts if the process is real: judges see your commit history, so every log row must match it.

## 3. Stage map (working names)

| # | Stage | Main artifacts |
|---|---|---|
| 1 | Understand | claim ledger, taxonomy, journey map, requirements, hazard log |
| 2 | Plan | ADRs, threat model, scaffold, CI, skills |
| 3 | Design | flows, English copy, hi draft strings (kn if time) |
| 4 | Build | rules engine, extraction, call-ready, evidence pack, drafts, prevention mode |
| 5 | Test | synthetic cases, eval gate, e2e, a11y, visual QA |
| 6 | Review | per-PR `/review`, privacy and safety audit, independent reviewer agent |
| 7 | Ship | deploy, README, demo mode, Lighthouse |
| 8 | Automate | source-watch job, nightly eval regression, pack integrity script |

## 4. Schedule (prompt IDs refer to `docs/CODEX_PLAYBOOK.md`)

### Understand, Plan, Design: 3 to 8 Dec

| Date | Prompts | Output |
|---|---|---|
| Thu 3 Dec | Gate 0, P01 | repo started, claim ledger begun |
| Fri 4 Dec | P02 | taxonomy and journey |
| Sat 5 Dec | P03 | requirements and hazard log |
| Sun 6 Dec | P04 | ADRs, data model, threat model |
| Mon 7 Dec | P05, P06 | scaffold, CI green, skills tested |
| Tue 8 Dec | P07, P08, review | flows, English copy, hi drafts flagged for review |

**Gate 1 (8 Dec):** CI green on an empty app · requirements traced to tests · hazard log read by you · skills load.

### Build: 9 to 15 Dec

| Date | Prompts | Output |
|---|---|---|
| Wed 9 Dec | P09 | rules engine, verify-rules |
| Thu 10 to Fri 11 Dec | P10 | extraction plus eval baseline |
| Sat 12 Dec | P11 | intake and call-ready screen |
| Sun 13 Dec | P12 | evidence pack |
| Mon 14 Dec | P13 | drafts and tracker |
| Tue 15 Dec | P14, review | prevention mode |

**Gate 2 (15 Dec):** screenshot → call-ready → evidence export works end to end on at least 3 synthetic cases · preview deployed · every PR has a `/review` entry in the log.

### Test and Review: 16 to 21 Dec

| Date | Prompts | Output |
|---|---|---|
| Wed 16 Dec | P15 | 60+ synthetic cases, 10% human spot-check |
| Thu 17 Dec | P16 | eval gate in CI, deliberate-break demo |
| Fri 18 Dec | P17 | e2e, latency, a11y, zero-network test |
| Sat 19 Dec | P18, P19 | visual QA and fixes, effort A/B experiment |
| Sun 20 Dec | P21 (plan) | privacy and safety audit report |
| Mon 21 Dec | P21 (fixes), review | critical findings closed with tests |

**Gate 3 (21 Dec):** eval gate enforced · audit criticals closed with tests · a11y has no serious violations · hi safety strings reviewed by a fluent person, or visibly flagged as unreviewed.

### Ship, Automate, Package: 22 to 26 Dec

| Date | Prompts | Output |
|---|---|---|
| Tue 22 Dec | P23 | live URL, README, demo mode |
| Wed 23 Dec | P24 | source-watch automation |
| Thu 24 Dec | P25, P26 | nightly workflow, independent review |
| Fri 25 Dec | P26 fixes, P27 | Evidence Pack assembled and integrity-checked |
| Sat 26 Dec | submit | final checklist, submission form |
| Sun 27 to Mon 28 Dec | buffer | emergencies only |

**Gate 4 (26 Dec):** every item in section 7 ticked, at least 48 hours before the deadline.

P22 (Ultra sweep) is dropped from this schedule. Add it back only if you are ahead.

## 5. Weekly review (15 minutes, on 8, 15, 21 and 25 Dec)

1. Reconcile `LOG.md` against `git log`: every session has a row, every SHA exists.
2. Ratchet `evals/thresholds.json` upward where the numbers allow, in a PR.
3. Check `/status` usage and plan the heavy prompts (Astra, Extra High) for the coming days.
4. Re-read the hazard log. Has anything changed?

## 6. Cut list (drop in this order)

1. P22 Ultra sweep (already dropped)
2. Kannada (default is Hindi only; add Kannada only if ahead, and be explicit about it)
3. P25 autofix step (keep the nightly eval run)
4. `.ics` reminders in P13
5. Prevention mode polish (keep the basic red-flag check)

If you fall more than one day behind at any gate, cut the next item immediately rather than compressing testing.

**Never cut:** extraction → call-ready → evidence pack, rules engine with sources (P09), the eval gate (P16), the audit (P21), the source-watch automation (P24), the Evidence Pack (P27).

## 7. Submission checklist

- [ ] Public GitHub repo with real commit history and `AGENTS.md`.
- [ ] Evidence Pack (`docs/evidence/EVIDENCE_PACK.md`): stage coverage matrix, model/effort table, modes and skills used, A/B result, 3 to 5 "where Codex was wrong and what I did" retros, verification artifacts (CI runs, eval results), limitations. Numbers come from `scripts/pack-stats`, not from memory.
- [ ] Live URL (or runnable release) that loads offline after first visit.
- [ ] README: problem with sourced figures, what it does and does not do, privacy model, how it differs from existing efforts, how to run the evals.
- [ ] `scripts/check-log-integrity` passes.
- [ ] Submission form filled in using the exact link and file names (the form is linked from the access page).

## 8. Risks

| Risk | Likelihood | Mitigation |
|---|---|---|
| Lost days at the start (clock began 29 Nov) | Certain | Compressed schedule, cut list, no slack for rework |
| OCR accuracy on real-world screenshots is poor | High | Deterministic parsers, confirmation UI (HR-8), report honest numbers, do not tune thresholds to hide it |
| A rule or helpline number is wrong or stale | Medium, high impact | HR-2, `$source-verifier`, source-watch automation, `unverified` fallback to an official link |
| Hindi quality | High | Flag as unreviewed (HR-7), find a fluent reviewer |
| Usage limits on your plan | Medium | Astra only for P03, P04, P21, P26; check `/status` first; log any substitution truthfully |
| Scope creep | High | Cut list; one prompt, one PR |
| Pitch overclaims impact | Medium | Report only measured things (extraction accuracy, time-to-ready); never claim fraud prevented |
