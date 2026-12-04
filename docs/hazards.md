# GoldenHour hazard register

Draft — review before sending

Severity describes the potential harm before mitigation. **Critical** covers plausible additional financial loss, sensitive-data disclosure or irreversible evidence loss. **High** covers materially delayed or misdirected reporting. **Moderate** covers recoverable confusion or rework. Each test ID refers to a specific input, action and expected result in the [requirements](requirements.md). Coverage is planned until that test is implemented and exercised.

| ID | Hazard and triggering condition | Potential harm | Severity | Mitigation | Requirement / planned test |
| --- | --- | --- | --- | --- | --- |
| HZ-001 | Evidence collection delays reporting | A person without a receipt gives up before reaching the call action. | High | Keep calling available throughout intake. | FR-001 / T-001 |
| HZ-002 | Wrong number dialled | A copied suspect number or outdated dial target directs the victim back to the impersonator. | Critical | Bind label and dial action to the same verified rule. | FR-002 / T-002 |
| HZ-003 | Failed call becomes a dead end | A failed call leaves the victim waiting or believing a complaint exists. | High | Offer the verified portal route and retain the actual reporting state. | FR-003 / T-003 |
| HZ-004 | Invented call requirements or helper disclosure | A helper sees the whole case on the clipboard or the victim delays calling to complete a supposed operator checklist. | Critical | Keep fields optional for calling and copying specific to one field. | FR-004 / T-004 |
| HZ-005 | Invented or misattributed transaction detail | A parser attributes a suspect’s identifier to the beneficiary or supplies a missing amount. | High | Retain the evidence span and evaluate each field against labelled examples. | FR-005 / T-005 |
| HZ-006 | Confident OCR error reaches a complaint | A wrong digit sends the bank looking for the wrong payment or recipient. | High | Require explicit confirmation of critical fields at any confidence and of every low-confidence field. | FR-006 / T-006 |
| HZ-007 | Draft wrongly assigns blame | A debit in a KYC or remote-access scenario becomes a claim that the victim authorised the transfer. | High | Distinguish observed evidence from the victim’s account and unknowns. | FR-007 / T-007 |
| HZ-008 | Original evidence lost or silently altered | An interrupted export, image conversion or incomplete archive destroys or misrepresents the only available copy. | Critical | Preserve originals byte for byte and verify archive contents on retry. | FR-008 / T-008 |
| HZ-009 | Draft mistaken for a filed complaint | A person leaves after previewing a bank email or police complaint because it looks submitted. | High | Label drafts in preview and export and keep filing status independent. | FR-009 / T-009 |
| HZ-010 | Missing or mixed-up acknowledgements | A bank reference is mistaken for the helpline SMS and the victim misses portal follow-up. | High | Store references by channel and surface missing follow-up explicitly. | FR-010 / T-010 |
| HZ-011 | Reminder mistaken for a deadline | The victim waits until a personal reminder or a private account identifier appears on a shared calendar. | Critical | Label personal reminders and minimise exported calendar data. | FR-011 / T-011 |
| HZ-012 | Wrong bank or date regime | A rule for another bank class or transaction date leads someone to rely on inapplicable reporting or liability guidance. | High | Test both sides of the effective date for each covered institution. | FR-012 / T-012 |
| HZ-013 | Fake bank support presented as official | A victim contacts the impersonator again through an unverified bank link. | Critical | Use only verified, applicable bank routes. | FR-013 / T-013 |
| HZ-014 | False reassurance | An unfamiliar scam gets a verdict that the victim reads as permission to proceed. | Critical | Bound the benign verdict and evaluate it on unfamiliar and benign examples. | FR-014 / T-014 |
| HZ-015 | Sensitive evidence solicited outside scope | A person discloses intimate material to a financial-fraud tool unnecessarily. | Critical | Provide the verified official reporting pointer without an intake flow. | FR-015 / T-015 |
| HZ-016 | Unsupported initial reporting cutoff | A fabricated one-hour cutoff discourages someone from reporting later. | High | Suppress unsupported durations and validate the fallback route separately. | NFR-001 / T-016 |
| HZ-017 | Stale rule still actionable | A superseded number keeps its dial button, or a failed recheck is recorded as fresh verification. | Critical | Preserve verification history and suppress confirmed-invalid actions together with their labels. | NFR-002 / T-017 |
| HZ-018 | Screenshots or case details leak | An OCR service, analytics call or diagnostic log exposes a victim’s screenshot. | Critical | Process locally and test both request capture and logs. | NFR-003 / T-018 |
| HZ-019 | Prior consent reused or raw data disclosed | A screenshot, account detail or credential is sent after a past session’s consent. | Critical | Require session consent and inspect the actual payload and logs. | NFR-004 / T-019 |
| HZ-020 | Deletion advice or instructions copied from a scam | The app repeats a scam message as advice and the victim destroys evidence or suffers additional loss. | Critical | Treat source text as evidence and test every generated guidance surface. | NFR-005 / T-020 |
| HZ-021 | Real victim data included in the repository | A real transaction screenshot ships as an example even though the surrounding fixture is labelled synthetic. | Critical | Review actual fixture contents and provenance. | NFR-006 / T-021 |
| HZ-022 | Mistranslated helpline instruction | An unreviewed translation changes the action a frightened caller takes. | Critical | Gate the exact critical text on fluent review and exercise the pending state. | NFR-007 / T-022 |
| HZ-023 | Call action inaccessible | Small targets, truncated text or unclear focus prevent an elderly user from reaching help. | High | Check the critical path at the target viewport in all supported locales. | NFR-008 / T-023 |
| HZ-024 | Heavy startup delays calling | A low-end device waits for OCR before the user can call. | High | Keep OCR off the launch path and enforce the initial bundle target. | NFR-009 / T-024 |
