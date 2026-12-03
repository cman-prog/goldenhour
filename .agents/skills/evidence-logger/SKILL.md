---
name: evidence-logger
description: Draft an Evidence Pack log entry for a finished Codex session: prompt id, stage, mode, model, effort, skills, outcome, commits, verification. Use at the end of every Codex session. Record only what actually happened; take model and effort from /status or the user.
---

# Evidence logger

Goal: a truthful, append-only record of how the project was really built.

## Steps

1. Read what actually happened: `git log -5 --stat`, the current branch name, and the verification output from this session.
2. Ask the user to paste `/status` output, or to confirm model, reasoning effort and mode. Do not infer them. If the user does not know, write `UNKNOWN`.
3. Fill the entry template in `docs/evidence/LOG.md`. Stage tag comes from the branch name or the prompt id in `docs/CODEX_PLAYBOOK.md`.
4. Include an honest `Retro` line: what went wrong, what was rejected, what was changed by hand.
5. Show the draft. Append it only after the user confirms.

## Never

- Invent, backfill or edit earlier entries. Corrections are new entries that reference the old one.
- Record a model, effort, test result or commit that did not happen in this session.
- Fill a field you cannot support; write `UNKNOWN` instead.
- Record an entry for a session that did not take place.
