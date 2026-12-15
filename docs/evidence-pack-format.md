# GoldenHour evidence pack v1

Draft — review before sending

From Saved evidence, open **Export evidence pack**, select the saved items to include, and choose **Download ZIP**. The browser saves a readable local ZIP. Check its contents before sharing. Originals can contain identifiers and embedded metadata. Call preparation details that were entered separately are held in session memory and are excluded. Text already present in a selected original stays in that original.

## Files

| Path | Contents |
| --- | --- |
| `originals/<uuid>` | Exactly the imported bytes, including the original UTF-8 encoding for pasted text. Each UUID is lowercase v4 and freshly assigned for the archive. |
| `extracted-fields.json` | A draft label, then selected originals and their extracted field instances, grouped by transaction or separate contact role. Each field has its identifier, kind, value, status, source span and candidate list. An unread original has an empty field list. |
| `timeline.md` | A draft timeline of selected evidence imports and review actions, distinguished by provenance. Timestamps are recorded UTC instants. An import or review time carries no transaction-time meaning. |
| `manifest.json` | Format version 1, UTC export time, case revision, draft label and an array sorted by archive path. Each payload entry includes its path, role, media type (`type`), byte length, SHA-256, capture time and capture provenance. |

A field is `confirmed` only when the latest stored decision explicitly confirms a value. Values awaiting review are `needs-confirmation`. An absent or skipped value is `unknown`. The candidate array preserves alternatives and confidence scores separately, including for a skipped field. A text source span uses start-inclusive and end-exclusive UTF-16 offsets. Image spans identify a frame and a rectangle in original pixels. A manual correction can have a null span if there is no matching candidate.

SHA-256 covers the exact uncompressed bytes of each listed file. The manifest omits itself from the array. Its ZIP entry comment stores `sha256:<64 lowercase hex digits>` over the exact manifest bytes. The current intake records import time and leaves original capture time null with `unknown` provenance. Generated files carry their creation time with `generated` provenance. Export reads one case revision and checks it again before starting the download. Cancellation or a revision change leaves existing evidence in place.

## Verification

Run `npm run verify-pack -- path/to/pack.zip`. A consistent pack exits zero. A failed check exits nonzero and identifies the affected entry when possible. The verifier reads in place and never extracts a file to the host filesystem. It checks the ZIP directory, paths, metadata, sizes, manifest checksum and every payload digest. V1 uses regular single-disk entries with stored or deflated data and no external references. It allows up to 128 originals, 16 MiB per entry, 32 MiB of uncompressed contents and a 33 MiB ZIP. It rejects duplicate, extra and missing entries.

These checks compare the supplied bytes with the checksums shipped alongside them. Anyone who changes both can create another internally consistent archive. The ZIP is unsigned.

[ADR 006](adr/006-evidence-pack.md) · [Data model](data-model.md) · [Privacy threat model](privacy-threat-model.md) · [FR-008 and NFR-003](requirements.md)
