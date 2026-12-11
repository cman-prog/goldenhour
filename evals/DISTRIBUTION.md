# Seed case distribution

The ten cases in [seed/](seed/) use fictional entities and identifiers. The inputs are text simulating receipts, pasted chats and a call transcript. Each expected block was labelled by hand from the text in its own file.

| Dimension | Counts |
| --- | --- |
| Scenario | Investment 2, digital arrest 1, UPI collect 1, remote access 1, fake customer care 1, KYC 1, benign 3 |
| Language | English 4, Hindi 2, mixed 4 |
| Difficulty | Clean 6, noisy 3, adversarial 1 |
| Input kind | OCR text 5, pasted chat 4, call transcript 1 |

Benign controls make up 30% of the seed set. They cover a payment confirmation, a debit alert and a KYC reminder.

## Held-out case distribution

The 12 cases in [holdout/](holdout/) were created after the seed baseline. They use fictional entities and identifiers, and their expected blocks were labelled by hand from each case's own input. The inputs are text fixtures; they are not OCR output from real screenshots.

| Dimension | Counts |
| --- | --- |
| Scenario | Investment 3, UPI collect 2, fake customer care 3, KYC 1, benign 3 |
| Language | English 9, Hindi 1, Kannada 1, mixed 1 |
| Difficulty | Clean 5, noisy 4, adversarial 3 |
| Input kind | OCR text 10, pasted chat 2 |

Benign controls make up 25% of the held-out set. The noisy cases separately cover merged text, a dropped amount grouping separator, a rupee sign rendered as `Rs`, and a line break inside a UTR. Two additional cases use Hindi and Kannada labels and native digits. Two chat cases each include several synthetic phone numbers and reserved-domain URLs. The set also includes one NEFT transfer and one card payment.

## Reading the labels

- A missing scalar is null. Empty phone and URL lists mean the text contains no extractable phone or URL.
- Amounts are strings in rupees with two decimal places. Timestamps use ISO 8601 with the offset shown by the input’s IST label. The `utr` field also holds a labelled card transaction reference.
- The two-payment fixture adds `expected.transactions` in receipt order and leaves single-payment fields unset as null. Each nested payment keeps its own amount, time, reference and recipient.
- The noisy OCR fixture corrects O/0 and l/1 in numeric fields. The mixed chat with a receipt uses the receipt’s labelled recipient and keeps the chat sender's UPI ID out of the beneficiary field.
- Phone numbers and URLs listed for extraction can come from untrusted evidence. Their presence in expected output grants no authority.
