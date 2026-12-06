# ADR 006 · Evidence pack v1 and byte-level verification

Draft — review before sending

**Status** Accepted for the GoldenHour architecture on 6 December 2026.

## Decision

Produce a ZIP with fflate from one case revision and the user’s selected evidence. Assign each included original an archive-local opaque ID. Store it as `originals/<id>` using lowercase ASCII UUIDs and exactly the imported bytes. For pasted text the original is the UTF-8 encoding captured at intake. Record media type as metadata. Include `extracted-fields.json` and `timeline.md`, restricted to selected evidence and approved case context. Label candidates and confirmed values separately. Keep source text inert and preserve originals without stamping them. Label generated human-readable output “Draft — review before sending”.

Store one UTF-8 `manifest.json` with format version 1, UTC export time, snapshot revision and an entries array sorted by archive path. Each entry has a unique path, role, media type, byte length, lowercase 64-hex SHA-256, capture time or null, and its provenance (user-reported, source metadata, generated, or unknown). Record import time separately for originals. Preserve uncertainty and any original timezone. Generated files use their creation time. Hash the exact uncompressed payload bytes, including line endings, with Web Crypto. Hash one payload at a time in a worker and handle allocation failure without altering the case. [Web Crypto digest](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/digest)

The manifest enumerates every regular payload other than itself. The independent verifier reads ZIP entries before extraction, recognises v1 only, requires one manifest and both derived files, rejects duplicates, unexpected entries, missing entries, unsafe paths, invalid types and malformed digests, then checks every size and digest. Enforce the allowed path grammar, reject links, and bound decompression and allocation for the verification device. Report the failing archive path and check. Never use an entry name as a host filesystem destination.

## Alternatives and reasons for rejection

A hash of the ZIP changes with packaging and cannot locate a changed payload. Hashing decoded pixels loses byte identity. Hashing the manifest inside its own entries would make its digest self-referential. Signatures would require a trusted signer and key lifecycle outside v1.

## Consequences and verification

Verification establishes consistency with the supplied manifest. A person who replaces both the payload and manifest can create a consistent replacement. It establishes neither authorship nor legal admissibility. Test byte preservation, edits, omission, duplicates, extra entries, unsafe names, interrupted export and concurrent edits under T-008.
