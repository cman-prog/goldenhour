# ADR 007 · Static hosting and release updates

Draft — review before sending

**Status** Accepted on 6 December 2026. Updated on 15 December 2026 to adopt GitHub Pages for the public release.

## Decision

Serve the static production build over HTTPS using GitHub Pages and GitHub Actions. Publish the checked `dist/` artifact from `main`. The workflow reads the site's base path from the Pages configuration and supplies it to Vite. The service worker, manifest, shell and OCR assets use that same path. Keep all runtime assets on the release origin. [GitHub Pages workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

On the first online visit, install the service worker and cache the public shell, OCR worker, core and language models. The Call action remains usable while setup runs. The home screen reports when offline setup is complete. OCR reads the prepared assets from Cache Storage. The app makes no routine network requests once setup is complete. An explicit portal navigation or dial action hands off to another service. The app does not put case material in the public cache.

Use the host's static caching policy for the entry point and service worker, and Vite's content-addressed URLs for bundled assets. A new service worker installs its own precache and waits for existing clients before activation. The initial app load can prepare missing public OCR assets on an online visit.

## Alternatives and reasons for rejection

Cloudflare Pages offers configurable response headers, but this release uses the repository's existing GitHub hosting and workflow access. GitHub Pages cannot apply a Cloudflare `_headers` file or this project's own response-header rules. The app sets a CSP and no-referrer policy in both entry documents. Response-header controls such as `frame-ancestors` and Permissions-Policy are unavailable with this setup. Projects under the same `github.io` origin share an origin-level trust boundary even when their paths and service-worker scopes differ. Vercel adds another hosting account and integration. Server rendering and functions add an execution boundary that the app does not need.

## Consequences and verification

The host sees public asset request metadata. Publish only static app assets with no analytics or case endpoint. GitHub Actions checks the artifact under its configured base path before publishing. A separate job opens the deployed HTTPS URL, verifies the scoped service worker and cached assets, reloads offline, and runs the sample and screenshot flows. For rollback, publish a corrected build with compatible storage readers and current reviewed rules. Keep interrupted installation, stale tabs and rollback in the release checklist. Apply T-017, T-018 and T-024.
