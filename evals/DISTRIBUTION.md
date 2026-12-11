# Seed case distribution

The ten cases in [seed/](seed/) use fictional entities and identifiers. The inputs are text simulating receipts, pasted chats and a call transcript. Each expected block was labelled by hand from the text in its own file.

| Dimension | Counts |
| --- | --- |
| Scenario | Investment 2, digital arrest 1, UPI collect 1, remote access 1, fake customer care 1, KYC 1, benign 3 |
| Language | English 4, Hindi 2, mixed 4 |
| Difficulty | Clean 6, noisy 3, adversarial 1 |
| Input kind | OCR text 5, pasted chat 4, call transcript 1 |

Benign controls make up 30% of the seed set. They cover a payment confirmation, a debit alert and a KYC reminder.

## Reading the labels

- A missing scalar is null. Empty phone and URL lists mean the text contains no extractable phone or URL.
- Amounts are strings in rupees with two decimal places. Timestamps use ISO 8601 with the offset shown by the input’s IST label. The `utr` field also holds a labelled card transaction reference.
- The two-payment fixture adds `expected.transactions` in receipt order and leaves single-payment fields unset as null. Each nested payment keeps its own amount, time, reference and recipient.
- The noisy OCR fixture corrects O/0 and l/1 in numeric fields. The mixed chat with a receipt uses the receipt’s labelled recipient and keeps the chat sender's UPI ID out of the beneficiary field.
- Phone numbers and URLs listed for extraction can come from untrusted evidence. Their presence in expected output grants no authority.
