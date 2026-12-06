# GoldenHour data model

Draft — review before sending

The public release and the private case database have separate lifetimes. The app can render its verified reporting actions with no case ID. Create a case only when the user chooses to save case material. Use opaque, locally generated keys for private records. Never place them in a route that can reach the host.

## Private records

| Entity and relationship | Stored fields | Write and read constraints |
| --- | --- | --- |
| Case · one per incident | ID, revision, creation/update instants, optional user-reported incident time, institution class, reported initiator/authorisation, narrative | New facts start unknown. Keep coerced, unrecognised and unknown distinct. Preserve the victim’s wording. Record no legal finding. |
| Original · many per case | Evidence ID, case ID, import token, original blob or captured UTF-8 text bytes, media type, byte length, import instant, optional capture time/zone and its source | The bytes are immutable. Capture time may be unknown. File metadata is evidence supplied by the source. Reuse an import token for a retry. Distinct imports may legitimately have identical bytes. |
| Extraction candidate · many per original | Candidate ID, case ID, original ID, parser/model version, field kind, contextual role, candidate value or unknown, confidence, source span | A text span specifies start inclusive/end exclusive in UTF-16 code units of the unchanged decoded text. An image span gives page/frame and bounding rectangle in original pixels from top left. Maintain the inverse transform after scaling or rotation. Unknowns without supporting evidence have no span. |
| Review decision · many per field | Case ID, field instance, candidate ID or user-entered source, previous decision ID, confirmed/corrected/rejected value, decision time | Append a decision and advance the case revision together. The latest valid decision selects the value. Preserve the original candidate. Keep a suspect’s contact separate from recipient identifiers. |
| Timeline event · many per case | ID, case ID, event kind, time and precision, timezone if known, provenance, optional evidence links and user text | An import timestamp cannot substitute for transaction time. Order unknown times separately. Never invent a timezone or missing time component. |
| Reporting contact and acknowledgement · many per case | Contact ID, channel, user-reported state and time. Reference ID, parent contact, channel, reference kind, user-entered value and optional receipt link | Helpline call, SMS acknowledgement, portal filing and bank complaint have distinct identities. A missing SMS is a valid state. Only explicit user input advances external filing state. |
| Reminder · many per case | ID, subject contact, user-selected local date/time and zone, optional applicable rule ID for separately displayed official guidance | A personal reminder retains its own label and date. Calendar output uses a neutral title and omits case identifiers and notes. |
| Draft · up to multiple versions per case and kind | ID, kind, template version, source case revision, confirmed-field references, edited text, updated instant | Mark edits as the user’s draft. On case changes, flag an older revision and offer regeneration with review before replacing edits. Rendering applies the draft label even after edits. |

Store transaction references, bank identifiers and phone-like values as strings to preserve leading zeros. Store amounts as a decimal representation with explicit currency and precision. Unspecified currency or ambiguous amounts remain unresolved. A confirmed field projection includes the decision, chosen role and source reference. All three templates consume this projection. A critical amount, reference or recipient identifier needs confirmation at every confidence level. Any low-confidence value also requires confirmation. Calling never depends on that projection.

## Public and transient records

| Record | Model and lifecycle |
| --- | --- |
| Release | Version plus matching public asset inventory, rule set, message catalogue and review registry. Activate complete releases together. |
| Reporting rule | Stable ID, ledger claim ID, status, typed value/action, official source URL, excerpt, verified date, institution and transaction scope, effective interval, review flag and withdrawal/correction state. Compare date-only transaction bounds in the rule’s stated calendar. Represent the start as inclusive and the end as exclusive. An unknown date cannot satisfy a dated qualifier. Record any current expiry separately from historical transaction applicability. |
| Localised message and review | Locale and typed message key, text, placeholder signature, safety classification and review attestation bound to the exact source/translation pair. English baseline approval enables per-string fallback. |
| Worker, preview and export job | In-memory job ID, case ID, expected revision, evidence selection and cancellation signal. Release object URLs, temporary buffers and job references on cancellation or completion. Worker output is a suggestion until the owning transaction accepts it. |
| Future adapter session | If enabled in a later release, keep consent, redacted preview and user key in memory. Never attach the session to a case, backup, diagnostics or export. |

## Transactions and failure handling

Scope every private read, index and cascade by case. A write checks the expected revision inside the transaction. If another tab changed the case, reload the new snapshot and ask the user to review conflicting edits. Never merge two incompatible confirmations silently. Publish committed changes to open views. Failed writes roll back and surface an unsaved state.

Version the database schema and migrate records in an IndexedDB upgrade transaction. Preserve original bytes, references, explicit unknowns and older review history. Represent newly introduced fields as unknown until reviewed. Close stale connections on a version change. On a blocked upgrade, quota failure or incompatible newer schema, keep the public reporting flow available and explain the storage state. Do not clear data to recover from a failed upgrade.

Build each export from one consistent snapshot. Read selected immutable blobs, decisions and timeline at the same revision. Recheck case existence and revision before releasing the download. If either changed, cancel and offer a fresh preview. Translate internal IDs into pack-local references consistently across files. Follow the [pack format](adr/006-evidence-pack.md) for byte hashing and provenance.

Explicit case deletion removes dependent records atomically, cancels jobs and clears in-app previews in all open tabs. Recheck existence before accepting a worker result so a stale tab cannot recreate a deleted case. Retrying a completed deletion is harmless. Explain that device originals, clipboard contents, print jobs and previously exported copies have their own lifetimes. Browser eviction and profile removal can also erase the app’s copy. The [storage decision](adr/002-storage.md) sets the protection boundary.
