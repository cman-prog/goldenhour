# Independent eval label canonicalisation

Values below were normalized from each fixture's own input using the data model and seed conventions. No value was copied from parser output. The even numbered reserve cases remain closed and were not edited.

| Case ID | Field | Old value | New value |
| --- | --- | --- | --- |
| `upi-clean-en-001` | timestamp | `2026-12-14 10:42` | `2026-12-14T10:42:00` |
| `neft-clean-en-003` | timestamp | `2026-12-16 11:18` | `2026-12-16T11:18:00` |
| `card-clean-en-005` | timestamp | `2026-12-17 08:20` | `2026-12-17T08:20:00` |
| `chat-multiple-en-007` | amount | `2300` | `2300.00` |
| `benign-upi-receipt-en-009` | timestamp | `2026-12-19 09:12` | `2026-12-19T09:12:00` |
| `benign-neft-receipt-en-011` | amount | `4500` | `4500.00` |
| `benign-neft-receipt-en-011` | timestamp | `2026-12-20 12:00` | `2026-12-20T12:00:00` |
| `benign-kannada-receipt-019` | timestamp | `2026-12-25 11:05` | `2026-12-25T11:05:00` |
| `card-kannada-noisy-017` | timestamp | `2026-12-24 09:40` | `2026-12-24T09:40:00` |
| `upi-hindi-hi-015` | utr | `४८२९१६३०７５４１` | `482916307541` |
| `upi-hindi-hi-015` | amount | `२,४५०` | `2450.00` |
| `upi-hindi-hi-015` | timestamp | `२०२६-१२-२२ १०:३०` | `2026-12-22T10:30:00` |

## Phone label review

`chat-multiple-en-007` contains `0000012345` described as the victim's bank sample line, `0000098765` as the caller's number, and `0000055512` as another number seen in the group. FR-005 requires phone extraction and victim evidence comparison but does not define whether a bank's own contact line belongs in reported evidence. The expected list includes `0000012345`. This is flagged for review and was not changed.

## Amount label correction

The expected amount for `card-kannada-noisy-017` is `null`. Its input `Rs. 1.2O0.50` does not establish a single amount. The user directed this correction after the audit.

## Timestamp precision

These timestamps were canonicalised to ISO date-time notation and the minute precision shown by their inputs. Seconds are omitted because the inputs do not state them.

| Case ID | Field | Old value | New value |
| --- | --- | --- | --- |
| `benign-card-receipt-en-013` | timestamp | `2026-12-20 15:09` | `2026-12-20T15:09` |
| `neft-clean-en-003` | timestamp | `2026-12-16T11:18:00` | `2026-12-16T11:18` |
| `upi-clean-en-001` | timestamp | `2026-12-14T10:42:00` | `2026-12-14T10:42` |
