---
name: source-verifier
description: Verify or update a factual India cyber-fraud reporting rule, such as a helpline, official portal, reporting window, or bank/RBI procedure, against a fetched primary official source and record its provenance in data/rules. Use for claim verification and rule maintenance. Do not use for general research summaries, UI changes, or synthetic test data.
---

# Source verifier

Goal: no fact reaches a frightened user unless a human can trace it to an official page.

## Steps

1. State the exact claim: value, scope, and who it applies to.
2. Find a primary source: cybercrime.gov.in, MHA/I4C, rbi.org.in, npci.org.in, or the bank's own domain (check that it really is the bank's domain). News articles and blogs may point you to a primary page but never count as verification.
3. Fetch the page. Copy the exact supporting text (max 200 characters) as `source_excerpt`.
4. Write or update the entry in `data/rules/<topic>.json`:

```json
{
  "id": "helpline-financial-fraud",
  "value": "...",
  "applies_to": "...",
  "source_url": "https://...",
  "source_excerpt": "...",
  "verified_on": "YYYY-MM-DD",
  "verified_by": "codex",
  "status": "verified"
}
```

5. If no primary source is found or the page is unreachable: `"status": "unverified"`, `"value": null`, and a `resolve_hint` saying what would settle it. The UI then shows a link to the official source instead of a value.
6. Run `npm run verify-rules` and show the output.
7. Report entries added, changed and unverified, with URLs. Ask the human to open each `source_url` once; only the human changes `verified_by` to `human-confirmed`.

## Never

- Fill a value from memory or from a secondary source.
- Change `verified_on` without re-fetching the source.
- Put a fact anywhere except `data/rules/`.
