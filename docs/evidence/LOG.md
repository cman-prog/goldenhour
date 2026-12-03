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
