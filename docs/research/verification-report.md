# Claim ledger verification report

Draft — review before sending

## Results

Re-checked the 56 rows marked `VERIFIED` in the [claim ledger](claim-ledger.md) on **2026-12-04** (India time). Results were **30 pass, 25 partial, 0 fail, and 1 could-not-refetch**. The first seven rows follow the requested product-impact order.

- **Pass** means the excerpt matches and supports the substantive claim in its source context, including the relevant question, heading, or sentence.
- **Partial** means the excerpt matches, but a material part of the claim needs additional text. The observation identifies where that text appears.
- **Fail** means the accessible source is unofficial, the excerpt is absent, or the full source contradicts or leaves a material claim unsupported.
- **Could-not-refetch** means a fresh request to the cited URL did not return the source content. The date records the attempt.

I requested all 13 distinct cited URLs during this audit and reused each fresh response for rows sharing that URL. I compared the text after normalizing whitespace and quotation styles. The rendered browser pages supplied content for NCRP, NPCI, MyUPI, and the 2025 payments-bank directions when the direct request returned a script shell, HTTP 403, or HTTP 502. The row links identify the primary publishers. NPCI links to MyUPI from its customer support navigation. NCRP and I4C identify MHA as the publisher, RBI publishes its own directions, and the Kerala Police and DoT pages identify the offices responsible for their notices.

| ID | Result | Observation | Fetch date (India time) |
| --- | --- | --- | --- |
| GH-01 | pass | The MHA-run NCRP homepage opened at `/home`. Its financial-fraud introduction includes the matching 1930 line. [NCRP home][home] | 2026-12-04 |
| GH-09 | pass | The CFCFRMS answer matches the 24-hour and SMS acknowledgement excerpt. It places formal NCRP filing after receipt of the acknowledgement from the 1930 report. [I4C FAQ][i4c-faq] | 2026-12-04 |
| GH-17 | pass | The same CFCFRMS answer matches the four example details and explicitly places them in the 1930 call. [I4C FAQ][i4c-faq] | 2026-12-04 |
| GH-15e | pass | Paragraph 3(2) matches the transaction-based applicability from 1 January 2027. The title and opening paragraph identify the covered commercial banks. [RBI commercial-bank amendment][cb26] | 2026-12-04 |
| GH-15f | pass | Paragraph 3(2) matches the transaction-based applicability from 1 January 2027. The title and opening paragraph identify payments banks. [RBI payments-bank amendment][pb26] | 2026-12-04 |
| GH-12b | pass | The rendered Other Product Complaint form displays the matching notice directing complaints in the three listed transaction categories to the customer’s own bank. [NPCI complaint register][npci] | 2026-12-04 |
| GH-13 | pass | The public FAQs opened in the rendered MyUPI page. In Fraud & Security Issues, the fake-seller answer matches the issue-type instruction. [NPCI MyUPI][myupi] | 2026-12-04 |
| GH-01a | pass | The CFCFRMS section matches the statement that the national helpline runs in every state and union territory. [I4C NCRP guidance][i4c-ncrp] | 2026-12-04 |
| GH-02 | could-not-refetch | The cited MHA PDF returned HTTP 404 on a direct request and displayed Page not found in the browser. An older indexed copy contains matching text, and the Ministry’s PIB release corroborates the immediate-reporting purpose. The cited PDF was unavailable on a fresh fetch. [Cited MHA PDF][mha-pdf], [MHA release via PIB][pib] | 2026-12-04 |
| GH-03 | pass | Paragraph 66 matches the advice to notify a covered commercial bank of an unauthorised electronic transaction as soon as possible. [RBI commercial-bank directions][cb25] | 2026-12-04 |
| GH-03a | pass | Paragraph 23 matches the advice to notify the payments bank of an unauthorised electronic transaction as soon as possible. [RBI payments-bank directions][pb25] | 2026-12-04 |
| GH-03b | partial | The channel list and 24-hour access match. The excerpt stops before the same sentence specifies the report types, including loss or theft of a payment instrument. Paragraph 66 corroborates the full claim. [RBI commercial-bank directions][cb25] | 2026-12-04 |
| GH-03c | partial | The channel list and 24-hour access match. The excerpt stops before the same sentence specifies the report types, including loss or theft of a payment instrument. Paragraph 23 corroborates the full claim. [RBI payments-bank directions][pb25] | 2026-12-04 |
| GH-04 | pass | The NCRP section labels the matching link as the website of I4C’s National Cybercrime Reporting Portal. [I4C NCRP guidance][i4c-ncrp] | 2026-12-04 |
| GH-05a | pass | The Ernakulam Rural Cyber Police notice includes the matching 24-hour statement. The attribution in the claim is to that police notice. [Kerala Police notice][kerala] | 2026-12-04 |
| GH-06 | pass | The CFCFRMS section matches the alternatives of calling 1930 or reporting through NCRP for financial cyber fraud. [I4C NCRP guidance][i4c-ncrp] | 2026-12-04 |
| GH-07 | pass | The types-of-cybercrime answer matches the category text and expressly lists online financial fraud under Report Other Cybercrimes. [NCRP FAQ][ncrp-faq] | 2026-12-04 |
| GH-07a | pass | The rendered `/home` page displays the matching complaint registration link. [NCRP home][home] | 2026-12-04 |
| GH-08 | pass | The same category answer matches the excerpt and includes mobile, online, and social media crimes. [NCRP FAQ][ncrp-faq] | 2026-12-04 |
| GH-08a | pass | The FAQ displays the matching separate category label and immediately describes the qualifying sexual abuse content types referenced by the claim. [NCRP FAQ][ncrp-faq] | 2026-12-04 |
| GH-11a | pass | The matching clause in paragraph 66 requires immediate preventive action on the account upon receipt of the unauthorised transaction report. [RBI commercial-bank directions][cb25] | 2026-12-04 |
| GH-12 | pass | Paragraph 66 matches the excerpt about the website home page. The enclosing sentence expressly calls for a direct complaint link. [RBI commercial-bank directions][cb25] | 2026-12-04 |
| GH-12a | pass | Paragraph 23 matches the excerpt about the payments bank’s website home page. The enclosing sentence calls for a direct complaint link. [RBI payments-bank directions][pb25] | 2026-12-04 |
| GH-15 | pass | Paragraph 67(2) matches the three-working-day threshold measured from receipt of the commercial bank’s communication for a qualifying third-party breach. [RBI commercial-bank directions][cb25] | 2026-12-04 |
| GH-15a | pass | Paragraph 24(2) matches the three-working-day threshold measured from receipt of the payments bank’s communication for a qualifying third-party breach. [RBI payments-bank directions][pb25] | 2026-12-04 |
| GH-15b | pass | Paragraph 71 matches the home-branch working schedule and exclusion of the day of receipt for Table 2. [RBI commercial-bank directions][cb25] | 2026-12-04 |
| GH-15c | pass | Paragraph 28 matches the home-branch working schedule and exclusion of the day of receipt for Table 2. [RBI payments-bank directions][pb25] | 2026-12-04 |
| GH-16 | pass | Paragraph 66 matches the requirement for immediate acknowledgement with the registered complaint number. [RBI commercial-bank directions][cb25] | 2026-12-04 |
| GH-16a | pass | Paragraph 23 matches the requirement for immediate acknowledgement with the registered complaint number. [RBI payments-bank directions][pb25] | 2026-12-04 |
| GH-25 | pass | The Other Cybercrimes filing answer matches the name and valid Indian mobile number requirement. [NCRP FAQ][ncrp-faq] | 2026-12-04 |
| GH-25a | pass | The same filing answer matches the statement that the red-asterisk fields are mandatory. [NCRP FAQ][ncrp-faq] | 2026-12-04 |
| GH-25b | partial | The evidence retention sentence matches. The bank statement and online money transfer receipt examples appear in the following list, outside the excerpt. [NCRP FAQ][ncrp-faq] | 2026-12-04 |
| GH-26 | pass | The status answer matches the acknowledgement-number excerpt and limits tracking to the stated complaint routes. [NCRP FAQ][ncrp-faq] | 2026-12-04 |
| GH-27 | pass | The suspected-fraud reporting note matches both options for people who have already lost money. The footer identifies DoT as the publisher. [DoT Chakshu][chakshu] | 2026-12-04 |
| GH-28CB-01 | partial | The coercion excerpt matches. Paragraph 4(15A) also covers fraudulently obtained credentials and unauthorised transactions. Paragraphs 4(10D) and 4(26B) supply the card and unauthorised-transaction definitions. [RBI commercial-bank amendment][cb26] | 2026-12-04 |
| GH-28CB-02 | partial | The excerpt matches paragraph 76G. That paragraph supplies the early reporting steps and channels, while 76J requires the bank to repeat the cybercrime reporting advice after receiving a report. [RBI commercial-bank amendment][cb26] | 2026-12-04 |
| GH-28CB-03 | partial | The app excerpt matches 76G(3). Subparagraphs 76G(1)–(3) together supply the 24-hour access, debit or credit card coverage, transaction-alert SMS number, and website and app links. [RBI commercial-bank amendment][cb26] | 2026-12-04 |
| GH-28CB-04 | partial | The timestamp excerpt matches 76I. The rest of 76I requires immediate acknowledgement with the complaint number. Paragraph 76J supplies preventive action and communication to the customer. [RBI commercial-bank amendment][cb26] | 2026-12-04 |
| GH-28CB-05 | partial | The reversal excerpt matches 76L. The bank-fault condition and relief without a customer report are in that paragraph. Paragraphs 76K and 76O separately establish the burden of proof and bank responsibility for later unauthorised loss. [RBI commercial-bank amendment][cb26] | 2026-12-04 |
| GH-28CB-06 | partial | The duration matches 76M. The paragraph supplies the transaction-date start, the third-party-breach zero-liability conditions, and the bank policy rule after the cutoff. Paragraphs 67–71 of the 2025 directions confirm the previous thresholds. [RBI commercial-bank amendment][cb26], [2025 directions][cb25] | 2026-12-04 |
| GH-28CB-07 | partial | The excerpt matches within a phrase that includes a preceding negation. Paragraph 76N ties pre-report liability to ineligible losses. Paragraphs 4(20C)(ii) and 76P supply the prompt-notification and waiver provisions. [RBI commercial-bank amendment][cb26] | 2026-12-04 |
| GH-28CB-08 | partial | The excerpt matches the domestic ceiling. Paragraph 76Q also supplies the 60-day cross-border ceiling and measures both from receipt of the complaint. The earlier 90-day ceiling appears in 2025 paragraph 73. [RBI commercial-bank amendment][cb26], [2025 directions][cb25] | 2026-12-04 |
| GH-28CB-09 | partial | The provisional-credit term matches 76R. The five-calendar-day credit-card deadline and final reversal terms are in that paragraph. Paragraph 4(25A) defines the restrictions on provisional credit. The former general deadline is in 2025 paragraph 72. [RBI commercial-bank amendment][cb26], [2025 directions][cb25] | 2026-12-04 |
| GH-28CB-10 | partial | The helpline number matches 76T(1)(b). The rest of 76T(1) supplies the five-day reporting condition, eligibility, payment cap, lifetime limit, and joint-account explanation. [RBI commercial-bank amendment][cb26] | 2026-12-04 |
| GH-28CB-11 | partial | The one-year excerpt matches 76U. Paragraph 76T(4)–(5) and Annex II(1) supply the form, complaint reference and copy, and five-calendar-day payment clock. [RBI commercial-bank amendment][cb26] | 2026-12-04 |
| GH-28PB-01 | partial | The coercion excerpt matches. Paragraph 4(9A) also covers fraudulently obtained credentials and unauthorised transactions. Paragraphs 4(7D) and 4(13B) supply the card and unauthorised-transaction definitions. [RBI payments-bank amendment][pb26] | 2026-12-04 |
| GH-28PB-02 | partial | The excerpt matches paragraph 33G. That paragraph supplies the early reporting steps and channels, while 33J requires the payments bank to repeat the cybercrime reporting advice after receiving a report. [RBI payments-bank amendment][pb26] | 2026-12-04 |
| GH-28PB-03 | partial | The app excerpt matches 33G(3). Subparagraphs 33G(1)–(3) together supply the 24-hour access, debit card coverage, transaction-alert SMS number, and website and app links. [RBI payments-bank amendment][pb26] | 2026-12-04 |
| GH-28PB-04 | partial | The timestamp excerpt matches 33I. The rest of 33I requires immediate acknowledgement with the complaint number. Paragraph 33J supplies preventive action and communication to the customer. [RBI payments-bank amendment][pb26] | 2026-12-04 |
| GH-28PB-05 | partial | The reversal excerpt matches 33L. The payments-bank fault condition and relief without a customer report are in that paragraph. Paragraphs 33K and 33O separately establish the burden of proof and payments-bank responsibility for later unauthorised loss. [RBI payments-bank amendment][pb26] | 2026-12-04 |
| GH-28PB-06 | partial | The duration matches 33M. The paragraph supplies the transaction-date start, the third-party-breach zero-liability conditions, and the payments-bank policy rule after the cutoff. Paragraphs 24–28 of the 2025 directions confirm the previous thresholds. [RBI payments-bank amendment][pb26], [2025 directions][pb25] | 2026-12-04 |
| GH-28PB-07 | partial | The excerpt matches within a phrase that includes a preceding negation. Paragraph 33N ties pre-report liability to ineligible losses. Paragraphs 4(10B)(ii) and 33P supply the prompt-notification and waiver provisions. [RBI payments-bank amendment][pb26] | 2026-12-04 |
| GH-28PB-08 | partial | The excerpt matches the domestic ceiling. Paragraph 33Q also supplies the 60-day cross-border ceiling and measures both from receipt of the complaint. The earlier 90-day ceiling appears in 2025 paragraph 30. [RBI payments-bank amendment][pb26], [2025 directions][pb25] | 2026-12-04 |
| GH-28PB-09 | partial | The value-dating excerpt matches 33R. That paragraph supplies the original-date and interest or charge provisions. Paragraph 4(7) replaces the former section. The general provisional-credit deadline appears in 2025 paragraph 29 and is absent from the replacement section. [RBI payments-bank amendment][pb26], [2025 directions][pb25] | 2026-12-04 |
| GH-28PB-10 | partial | The helpline number matches 33T(1)(b). The rest of 33T(1) supplies the five-day reporting condition, eligibility, payment cap, lifetime limit, and joint-account explanation. [RBI payments-bank amendment][pb26] | 2026-12-04 |
| GH-28PB-11 | partial | The one-year excerpt matches 33U. Paragraph 33T(4)–(5) and Annex I(1) supply the form, complaint reference and copy, and five-calendar-day payment clock. [RBI payments-bank amendment][pb26] | 2026-12-04 |

## Ledger checks

- **Counts** — 74 ledger rows, comprising 56 `VERIFIED` and 18 `UNVERIFIED`. Counts are the same before and after the audit. All 22 amendment-detail rows carry the 1 January 2027 applicability, confirmed by paragraph 3(2) in both amendments.
- **Resolution criteria** — All 18 `UNVERIFIED` rows specify evidence that would resolve the question. The rows identify official hours or timing guidance (GH-05, GH-10), portal forms or guides (GH-07b, GH-25c), bank procedures or terms (GH-11, GH-12c, GH-13a, GH-14, GH-15d, GH-16b), or an official operator script, procedure, or field list (GH-17a through GH-24).
- **Excerpt length** — All 56 populated excerpts are at most 200 characters. The maximum is 176 characters (GH-07).
- **Downgrades** — None. The ledger matched the pre-audit copy byte for byte.

[home]: https://cybercrime.gov.in/
[ncrp-faq]: https://cybercrime.gov.in/faq
[i4c-faq]: https://i4c.mha.gov.in/FAQ.aspx
[i4c-ncrp]: https://i4c.mha.gov.in/ncrp.aspx
[mha-pdf]: https://www.mha.gov.in/MHA1/Par2017/pdfs/par2022-pdfs/RS06042022/3908.pdf#page=1
[pib]: https://www.pib.gov.in/PressReleasePage.aspx?PRID=1814120&lang=2&reg=48
[cb25]: https://www.rbi.org.in/scripts/BS_ViewMasDirections.aspx?id=13140
[pb25]: https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=13089
[cb26]: https://www.rbi.org.in/Scripts/BS_CircularIndexDisplay.aspx?Id=13543
[pb26]: https://www.rbi.org.in/Scripts/BS_CircularIndexDisplay.aspx?Id=13545
[npci]: https://www.npci.org.in/complaint-register
[myupi]: https://www.upihelp.npci.org.in/
[kerala]: https://ps.keralapolice.gov.in/ernakulamruralcyber-ps/notifications/National-Cyber-Crime-Reporting-Helpline-No-1930-3338
[chakshu]: https://sancharsaathi.gov.in/sfc/
