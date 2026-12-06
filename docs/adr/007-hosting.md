# ADR 007 · Static hosting and release updates

Draft — review before sending

**Status** Accepted for the GoldenHour architecture on 6 December 2026.

## Decision

Serve the static release over HTTPS on Cloudflare Pages. GitHub Actions builds the shell, public rules, reviewed messages and versioned OCR assets from reviewed repository inputs. Keep all runtime assets on the release origin. Use Pages static response headers for a restrictive CSP, no-referrer, MIME sniffing protection, denied framing and a permissions policy that disables unused device features. Limit script, worker and connection sources to the release’s needs, and test the minimum WASM permission required by the selected build. Block forms, unsolicited external connections and third-party scripts. [Cloudflare Pages headers](https://developers.cloudflare.com/pages/configuration/headers/)

Use immutable content-addressed asset URLs and a revalidatable entry document and service worker. Stage a complete release cache before activation. Keep the current release available to open clients until a coordinated reload, then remove unused public caches. Never cache case requests or provider traffic. An offline-ready session resolves assets from its installed release with no network fallback. Updates occur during a separate online preparation or user-initiated refresh. User-selected portal navigation and dialling are explicit external handoffs.

## Alternatives and reasons for rejection

GitHub Pages would need a different approach to the chosen response-header policy. Vercel static hosting is viable, but a second hosting integration adds release and verification work. Pages Functions and server rendering would introduce an unnecessary execution boundary.

## Consequences and verification

The host sees ordinary static request metadata. Publish no analytics or case endpoints. For rollback, build a corrected release with compatible storage readers and current reviewed rules so a rollback cannot revive a withdrawn destination. Test interrupted installation, offline first OCR, stale tabs, rollback and response headers on deployed assets. Apply T-017, T-018 and T-024.
