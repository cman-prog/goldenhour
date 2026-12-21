# Seed case human review

The user checked the expected labels for three of the ten seed cases against their input text.

| Case ID | Reviewer | Date | Result |
| --- | --- | --- | --- |
| `investment-two-payments-en-003` | User | 2026-12-09 | No label errors found |
| `remote-access-noisy-mixed-002` | User | 2026-12-09 | No label errors found |
| `investment-chat-receipt-mixed-007` | User | 2026-12-09 | No label errors found |

The user spot-checked `upi-utr-linebreak-en-004`, `upi-rupee-as-rs-en-003` and `chat-multiple-contacts-en-012` against their input on 2026-12-10. Codex stated that it wrote the cases before reading `src/extract`.

On 2026-12-10, at the user's instruction, the expected timestamp for `upi-merged-ocr-en-001` was corrected to `null` after the parser eval exposed the label error. The original label included a calendar date absent from the input.

After the P15 label audit, the expected amount for `card-kannada-noisy-017` was corrected to `null` at the user's instruction because the input `Rs. 1.2O0.50` does not establish a single amount.
