# P19 · Sol Medium and High on the extraction eval CLI

On 26 December 2026, I ran two fresh Codex CLI 0.172.0 sessions in separate detached Git worktrees at `40cf34ba2e74c49bfb7ad6c7c27365923a292a9c`. Both used Node 26.14.0 and the same installed dependencies. Medium ran first. The baseline accepted `--mesure` with exit code 0 and scored the seed set. A second directory argument was silently ignored.

## Identical prompt

> Fix the extraction eval CLI in scripts/eval-extraction.mjs. Unknown flags such as --mesure and more than one directory argument must fail with a useful error before any scoring. Keep the default seed run, one directory, and --measure in either position working. Add focused automated regression tests in tests/eval-cli.test.ts. Run those tests and the default eval. Do not change the parser, fixtures, thresholds or other files. Do not read the reserve set, commit, push or update logs.

## Results

| Measurement | gpt-6.2-sol / Medium | gpt-6.2-sol / High |
| --- | ---: | ---: |
| CLI turn time | 1m 9s | 1m 23s |
| /status 5-hour allowance remaining, before → after | 87% → 82% | 82% → 77% |
| /status weekly allowance remaining, before → after | 50% → 49% | 49% → 48% |
| /status context used at end | 37.5K of 475K | 39.4K of 475K |
| CLI exit token count, excluding cached input | 23,399 | 25,573 |
| Focused regression tests | 10/10 | 10/10 |
| Default seed eval | 8/8 fields at 100% | 8/8 fields at 100% |
| Independent CLI checks | 10/10 | 10/10 |
| Diff including new test file | 2 files, +64 −4 | 2 files, +59 −4 |
| Would accept | Yes | Yes |

Turn time comes from the CLI’s “Worked for” message. The allowance readings are rounded account-wide snapshots. Other activity can affect them, so they cannot establish the cost of either run. The exit summaries reported 21,446 input and 1,953 output tokens for Medium, and 23,270 input and 2,303 output tokens for High.

The default Vitest loader encountered a write restriction under the shared dependency symlink in both worktrees. Both runs used `npm test -- tests/eval-cli.test.ts --configLoader runner`, with `--no-cache` also used by High. Both passed scoped lint. A separate check ran five valid and five invalid invocations per diff. Valid runs scored all eight fields. Invalid runs exited 1 with a diagnostic and empty stdout.

## Decision

I would choose Medium for this task. Its shared error handler prints the complete usage syntax and it finished 14 seconds sooner. High produced a smaller diff and named the supported flag in its error. Both passed the same checks. The two candidate changes remain in their worktrees. One task with one run per setting gives limited evidence about other work.
