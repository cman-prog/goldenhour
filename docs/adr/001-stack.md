# ADR 001 · Application stack and drafts

Draft — review before sending

**Status** Accepted for the GoldenHour architecture on 6 December 2026.

## Decision

Use strict TypeScript and a React/Vite static shell. Bundle the verified national reporting rules and reviewed emergency strings with the shell. Render Call-Ready before starting case storage or OCR. Use vite-plugin-pwa for versioned local assets, Vitest for pure logic, Playwright and axe-core for browser checks, ESLint and Prettier for source checks, and GitHub Actions for CI.

Produce the portal field sheet, bank dispute email and police complaint from one reviewed template model per draft. Render plain text, a local editable preview and print CSS from the same confirmed-field projection. Download UTF-8 text. Include “Draft — review before sending” in each rendition. Only a user action opens the print dialog or saves a file.

## Alternatives and reasons for rejection

A server-rendered case workflow would put availability and victim data across a network boundary. A separate native app would introduce a second distribution path. Defer the section 4 pdf-lib default: maintaining a PDF layout and testing Indic shaping in another renderer buys little for v1’s text-and-print deliverables.

## Consequences and verification

Test the production shell with a blocked database and an idle OCR worker. Compare reviewed values, unknowns and draft labels across preview, text and print in each supported locale. Browser print layout varies, so include narrow and multipage samples. Apply T-001, T-009 and T-024.
