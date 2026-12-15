# GoldenHour architecture

Draft — review before sending

GoldenHour’s first screen can open Call-Ready from an empty case. The shell needs only the installed public rules and reviewed messages to render that action. Intake, storage, OCR and drafting can each fail independently while the reporting route remains available. The first-hour journey and evidence review continue on the device. The user chooses when to dial, visit an official site or take a file out of the app.

## Decision records

| Decision | V1 choice |
| --- | --- |
| [Stack and drafts](adr/001-stack.md) | Strict TypeScript, React and Vite. Use editable draft previews, UTF-8 text and browser print. Defer pdf-lib. |
| [Storage](adr/002-storage.md) | Dexie over IndexedDB in the browser profile. Publish the limits of local storage and provide case deletion. |
| [OCR](adr/003-ocr.md) | Prepare same-origin Tesseract assets before promising offline readiness. Start the worker on demand. |
| [Optional language model](adr/004-optional-llm.md) | Deterministic v1. Reserve a future opt-in wording adapter with an allowlisted text payload. |
| [Language and review](adr/005-i18n.md) | Typed English, Hindi and Kannada messages with per-string review and English fallback. |
| [Evidence pack](adr/006-evidence-pack.md) | Versioned ZIP. Hash the exact bytes of each payload and expose an independent verifier. |
| [Hosting](adr/007-hosting.md) | Static HTTPS on GitHub Pages via GitHub Actions. Install versioned public assets separately from case work. |

## Module boundaries

| Owner | Reads | Provides and enforces |
| --- | --- | --- |
| Shell and Call-Ready | Public rule selections, resolved strings, optional confirmed fields | Immediate dial action and alternate verified portal route. The same selection supplies text, accessible name and destination. Opening an external route records no filing. |
| Rule loader | Reviewed public bundle, institution, transaction date and scope | Typed eligible actions, source and freshness state. It is the sole authority for links, numbers, windows and procedural steps. |
| Language resolver | Message catalogues, review registry, safe rule parameters | Approved wording or a labelled English fallback for each safety-critical string across UI, assistive text and documents. |
| Case repository | Case-scoped commands with an expected revision | Private snapshots, atomic edits, immutable original bytes and deletion. It alone writes case records. |
| Intake and extraction | Selected original or pasted text | Cancellable worker and deterministic parsers yield candidates with confidence, role and source spans. Importing evidence cannot create an outbound action. |
| Review | Candidate and source, victim’s corrections | Confirmed-field projection and user-reported narrative. Critical values and low-confidence candidates require explicit review. |
| Drafts and pack | Confirmed projection, user edits, selected evidence snapshot | Reviewed draft templates, local print/text, ZIP and verification. Draft export and evidence export are separate actions. |
| Tracker and reminders | Explicit contact events, references by channel, selected applicable rules | Follow-up choices, user-recorded filing state and neutral calendar export. Contact and acknowledgement have separate states. |
| Prevention and scope routing | Untrusted text, reviewed local patterns, requested track | Cautious fixed verdict or verified official pointer. An out-of-scope selection bypasses evidence intake. |
| Public asset installer | Release metadata and public application files | Atomic offline-ready release with version-matched worker, models, messages and rules. Its cache contains no private records. |
| Optional wording adapter | Future approved enumerated descriptors | Separate future consent and egress boundary. V1 has no provider dependency. |

A screenshot travels from local intake to the original store, then to the OCR worker and review screen. A confirmed correction flows to the drafts. The original and its provenance remain available to the pack builder. Pasted text enters the same parsers directly. Tracker entries begin with the user’s account of what happened. Returning from a dialler or a portal cannot establish that another person took the call or a complaint was filed.

## Rule selection and release lifecycle

1. Admit a reporting fact only from a verified claim in the [claim ledger](research/claim-ledger.md). Bundle the claim ID, status, official URL, excerpt, verification date, scope and effective period. An unresolved fact may point to a separately verified official route. Where that route is unavailable, omit the action and explain the gap.
2. Select each rule against its own conditions. An unknown bank, transaction date or authorisation cannot qualify a case for a narrower rule. Retain independently applicable national routes. Keep the call preparation list neutral while operator order and proxy policy remain unresolved. Never infer an initial reporting deadline from the product name.
3. An inconclusive recheck retains the last verified value, its original date and a review flag. A confirmed correction, withdrawal or expiry suppresses the affected value and actions. A replacement needs its own evidence. Resolve all displays, including existing case screens, against the active bundle.
4. Publish the updated bundle with compatible assets. Activate it as a unit and rerender affected screens. A disconnected installation can only know its installed release and locally evaluable validity limits. Show the verification date. During rollback, carry forward withdrawals and corrections.

## Implementation order and gates

| Order | Buildable increment | Gate before relying on it |
| --- | --- | --- |
| 1 | Scaffold the static shell, public rule validator, reviewed English baseline, locale resolver and release cache. Deliver the empty-case call and alternate route. | Replace a synthetic verified destination and compare screen, speech and dial target. Repeat with blocked storage and a pending translation. Measure startup. |
| 2 | Add versioned case storage, text intake, scope routing and review. Then introduce the offline OCR assets and worker. | Disconnect before first recognition. Check exact field spans, cancellation, unknowns, corrections and zero egress. A failed import must leave the call action usable. |
| 3 | Implement deterministic drafts, revision-bound export and the independent verifier. | Compare exports to originals, interrupt export, retry and verify a modified archive fails. Check previews, print and text for each draft. |
| 4 | Add channel-specific tracker, reminders, scoped bank guidance and prevention rules. | Run the date-boundary cases and six synthetic scenario families. Exercise a missing acknowledgement, an uncertain authorisation and the out-of-scope pointer. |
| 5 | Exercise the release and rollback paths on the selected host. Complete privacy, accessibility, performance, language and synthetic-data review. | Run the [test strategy](test-strategy.md) against a production build, including interrupted updates. Keep the future provider gate closed unless a separate decision and T-019 permit release. |

The [data model](data-model.md) defines storage and review invariants. The [privacy threat model](privacy-threat-model.md) identifies residual exposure. Acceptance and hazard ownership come from the [requirements](requirements.md) and [hazard register](hazards.md).
