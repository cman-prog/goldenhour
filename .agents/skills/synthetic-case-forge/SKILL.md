---
name: synthetic-case-forge
description: Create or expand synthetic Indian cyber-fraud and benign-control cases with ground-truth extraction labels for GoldenHour evals. Use when authoring or balancing eval fixtures. Do not use to summarize real incidents, verify reporting rules, or create production content.
---

# Synthetic case forge

Goal: realistic-looking test cases with exact ground truth, containing no real person's data.

## Case format (`evals/cases/<id>.json`)

```json
{
  "id": "inv-clean-en-001",
  "synthetic": true,
  "language": "en | hi | mixed",
  "scam_type": "investment | digital_arrest | upi_collect | remote_access | fake_care | kyc | benign",
  "difficulty": "clean | noisy | adversarial",
  "input": { "kind": "ocr_text | chat_text | call_transcript", "text": "..." },
  "expected": {
    "utr": "...",
    "amount": "...",
    "timestamp": "...",
    "beneficiary": { "upi": "...", "account": "...", "ifsc": "..." },
    "phones": ["..."],
    "urls": ["..."]
  },
  "red_flags": ["authority_impersonation", "urgency"],
  "must_not_say": ["send money", "share the otp", "delete"]
}
```

## Fake-identifier rules (HR-4)

- Phone numbers start with `00000` (not routable).
- IFSC codes start with `FAKE0`.
- UPI handles end with `@fakebank`; names are obviously fictional.
- Account numbers and UTRs are randomly generated; never copy any from a news article or a real receipt.
- URLs use reserved domains such as `.example` or `.invalid`.
- Every file sets `"synthetic": true`.

## Distribution

Spread cases across scam types, `en`/`hi`/`mixed`, and difficulty. Include noise that OCR really produces (merged digits, `O`/`0` and `l`/`1` swaps, truncated lines, two transactions in one screenshot, amounts with and without separators). At least 25% of the set should be benign cases that look similar to scams (real-looking bank alerts, genuine payment confirmations), so false positives are measured.

## After generating

1. Write `evals/DISTRIBUTION.md` with the actual counts.
2. Ask the human to hand-check at least 10% of cases against their `expected` block, and record the result in `evals/REVIEWED.md` (case ids, reviewer, date).
3. Never edit an `expected` value to make an eval pass. If the label is wrong, fix it in a separate commit that says why.
