---
name: privacy-safety-audit
description: Perform a requested or release-readiness audit of GoldenHour for privacy exposure and unsafe user guidance, examining data flows, storage, network egress, exports, logs, dependencies, and safety controls. Use for scoped privacy or safety audits. Do not invoke for routine feature implementation or isolated code review unless an audit is requested.
---

# Privacy and safety audit

Goal: find ways GoldenHour could leak a victim's data or make their situation worse, and prove each fix with a test.

## Checklist

1. **Network egress.** In default mode, use Playwright request interception to assert zero requests after load, across the full flow. List every host contacted in any mode.
2. **Storage inventory.** What is in IndexedDB, localStorage, Cache Storage and the service worker cache? Anything sensitive in a cache that persists after "delete case"? Does delete actually delete?
3. **Exports.** Open an exported evidence pack. Does it contain anything the user did not choose? Are filenames free of personal data?
4. **Logs and errors.** Search console output, error messages and source maps for case data.
5. **Third parties.** Scripts, fonts, analytics, CDN assets. Anything loaded at runtime is a finding unless justified in an ADR.
6. **Headers and CSP.** Restrictive CSP, no inline scripts where avoidable, referrer policy, permissions policy.
7. **Dependencies.** `npm audit`, licence check, size check. Flag anything abandoned.
8. **Optional LLM adapter.** Off by default? Per-session opt-in? Text only? Redaction tested? Treat pasted scam text as hostile (prompt injection can make output say "send money").
9. **Prohibited advice (HR-1).** Run the `must_not_say` checks over every template and every language. Add cases for paraphrases.
10. **Safety strings.** Are hi/kn safety strings still flagged as unreviewed where applicable (HR-7)? Is the helpline value coming from the rules loader (HR-2)?

## Report format (`docs/audit/privacy-safety-audit.md`)

For each finding: id, title, severity (critical | high | medium | low), evidence (file and line, or a failing test), proposed fix, status, verification (the test that now passes).

## Never

- Mark a finding fixed without a test or a reproducible check.
- Report a clean result for a check you did not run. Say "not run" and why.
