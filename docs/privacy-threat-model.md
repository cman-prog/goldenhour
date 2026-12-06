# GoldenHour privacy threat model

Draft — review before sending

The person using the device controls reporting and disclosure. A trusted helper may operate the screen without needing a whole-case export. V1 stores case material in the current browser profile and serves public assets from one static origin. The profile and the installed release must be trustworthy for local handling to protect the case.

## Assets and trust boundaries

| Boundary | Assets crossing it | Allowed crossing |
| --- | --- | --- |
| Reviewed repository and CI → static origin → installed release | Executable shell, OCR models, public rules and translations | Reviewed, pinned public build inputs and versioned assets during installation or explicit refresh. The host can observe request metadata. |
| Device picker or paste → app and OCR worker | Original bytes, chats, receipts, identifiers and embedded instructions | User-selected local intake. Treat every pixel, string and metadata field as untrusted. The worker is a processing boundary within the origin and shares its trust. |
| App memory ↔ browser profile storage | Original blobs, candidates, corrections, case history, drafts, acknowledgements | Case-scoped repository access in IndexedDB. Public service-worker caches hold application assets only. Other people with profile access are within this boundary. |
| App → OS, helper or external service | Dial destination, official link, copied value, archive, draft, calendar item or print job | Specific user action with a visible destination or preview. The app cannot control copies after handoff. |
| Future adapter → provider | Allowlisted redacted wording descriptors, authentication key and connection metadata | Absent in v1. Any future opt-in authorises only the previewed request and fixed destination for that session. |

## Threats, controls and residual exposure

| Threat and affected asset | Mitigation and owner | Residual exposure / verification |
| --- | --- | --- |
| A pasted contact becomes a trusted bank or helpline action | Rule loader owns destinations. Render suspect contacts as inert evidence. Compare the visible, spoken and dialled values. | A user can still use a contact outside the app. FR-002 / T-002 and FR-013 / T-013. |
| Logs, error reports, URLs or caches disclose a receipt | Shell and installer exclude analytics, private URL parameters, diagnostic payloads and case entries from caches. Test page, worker and service-worker requests. | The static host observes ordinary asset requests. Inspect requests, logs and caches using synthetic canaries. NFR-003 / T-018. |
| Host or compromised release gains origin-level access | Release owner restricts CI publishing access, reviews dependencies and pins inputs. Serve restrictive response headers, keep assets same-origin and rehearse corrective releases. | A malicious same-origin release could read IndexedDB. Verify production headers and release contents in addition to NFR-003 / T-018. |
| Shared profile, unlocked device or helper exposes stored material | Repository explains storage scope before saving, isolates cases and supports deliberate deletion of the app’s copy. Call-Ready also works with no saved case. | People or software with profile access may read it. Inspect cross-case isolation, deletion and stale-tab behaviour alongside T-004 and T-018. |
| Evidence content or model output impersonates app instructions | Render as inert text, distinguish quoted evidence, use reviewed templates, constrain any future model output and keep it away from action selection. | A person can still read hostile content in an original. Exercise every output surface and language. NFR-005 / T-020. |
| A correction attaches a suspect’s identifier to the victim’s recipient | Review owner preserves roles, original spans and candidate history. Confirm critical fields before copying or drafting. | Human confirmation can still be mistaken. FR-005 / T-005 and FR-006 / T-006. |
| A helper, clipboard manager, printer or calendar receives excess information | Copy one confirmed value on request. Show export selection and destination, use neutral calendar content and require a user handoff. | Clipboard history, spoolers, downloads and calendar sync are outside app control. FR-004 / T-004, FR-009 / T-009 and FR-011 / T-011. |
| Export changes bytes, includes unrelated evidence, or overstates authenticity | Pack owner exports a selected snapshot, validates scoped joins and verifies each payload against its manifest. Explain the limits of an unsigned manifest. | An archive contains readable originals, including embedded metadata. A recipient can replace both payload and manifest. Exercise case isolation and tamper detection. FR-008 / T-008. |
| Quota, eviction, migration or interrupted export loses the only app copy | Repository commits atomically, keeps originals immutable and reports unsaved state. Exporter permits retry. Keep the public reporting route available. | Evicted profile data may be unrecoverable. Exercise failure injection and reload. FR-001 / T-001, FR-008 / T-008 and FR-010 / T-010. |
| Deleted material reappears from open previews or delayed jobs | Repository cascades deletion in a transaction, signals tabs and checks case existence and revision before publishing results. | Previously downloaded files and OS copies persist. Exercise deletion during OCR and pack preparation alongside NFR-003 / T-018. |
| Stale rules or mistranslation direct sensitive information to the wrong place | Pin actions and labels to the same approved rule. Remove withdrawn actions on release activation. Apply reviewed English per string where approval is missing. | A disconnected installation cannot receive a new withdrawal. Check visible verification dates and installed release transitions. NFR-002 / T-017 and NFR-007 / T-022. |
| Future provider receives identifying text, images or retained keys | Adapter owner allows only enumerated descriptors, rejects free text, previews exact output and clears the in-memory key on revocation. Keep the default path offline. | Provider sees request metadata and authenticates the request. Require capture tests before enabling the feature. NFR-004 / T-019. |
| Real or intimate data enters fixtures, support material or an inappropriate intake | Release owner checks fixture pixels, metadata and provenance. Scope router directs an out-of-scope enquiry to the official track before intake. | A person may still select a sensitive file in a financial case. Make selection and export review explicit. NFR-006 / T-021 and FR-015 / T-015. |

Use synthetic inputs for every exercise. The [test strategy](test-strategy.md) identifies the planned acceptance gates. This model records design controls and their limits. Device compromise, shared-profile access and OS-managed copies remain outside the app’s protection.
