# ADR 002 · Local case storage

Draft — review before sending

**Status** Accepted for the GoldenHour architecture on 6 December 2026.

## Decision

Use one versioned Dexie database within the app’s browser origin. Store private records and original blobs in IndexedDB, with case-scoped indexes and transactional writes. Keep short-lived UI selections in memory. Cache Storage contains only public release assets. Avoid case material in browser URLs, web storage, console output and service-worker caches. Document shared-profile exposure before the first save.

Deleting the app’s copy requires explicit selection of the case and confirmation of the scope. Invalidate running jobs, remove that case’s records in one transaction, release previews and refresh open tabs. Files already exported and originals selected from the device remain under the user’s control. See the [data model](../data-model.md).

## Alternatives and reasons for rejection

Cloud sync would require a service holding case data. LocalStorage gives neither the blob model nor the transactional case updates this design needs. A passphrase vault would add lockout, key management and recovery work. The accepted v1 boundary is the browser profile.

## Consequences and verification

Quota failure, profile removal and browser eviction can cause unavailable or lost data. Report failed writes as unsaved and keep calling accessible. Exercise reload, quota abort, two-tab conflicts, interrupted migration, deletion during OCR and export retry using synthetic cases. See T-008, T-010 and T-018.
