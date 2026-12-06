# ADR 004 · Optional LLM and redaction boundary

Draft — review before sending

**Status** Accepted for the GoldenHour architecture on 6 December 2026.

## Decision

Defer the provider connection in v1. The production build has no model endpoint, key entry or provider SDK. Reserve a narrow future port for suggesting plain-language wording from a fixed vocabulary of reviewed scenario descriptors. A proposal to enable it must name the provider, endpoint and data-handling terms.

Build any future request from allowlisted enumerated descriptors and a locale, serialised as text. Exclude names, contact details, credentials, amounts, transaction references, timestamps, URLs, pasted free text, screenshots and filenames. Reject unknown fields or unrecognised descriptor values. Show the exact outbound text and destination, require fresh session opt-in plus an explicit send. Keep the user’s key only in memory and use it only for authentication to the fixed HTTPS endpoint. Disallow redirects, tool calls, telemetry and transcript persistence. Clear session state on exit or revocation.

Provider output is untrusted. Validate against the intended wording task and safety policy before any display. On refusal, timeout, invalid output or revoked consent, use the reviewed deterministic wording. Calling, rule selection, filing destinations, drafts and prevention verdicts have no adapter dependency.

## Alternatives and reasons for rejection

A relay would add another recipient of case material and keys. Regex-masking an entire case could miss identifiers in free text. Passing raw scam text to the provider also gives untrusted instructions unnecessary influence.

## Consequences and verification

V1 checks the absence of egress in T-018. Before any future release, T-019 must capture the actual outbound body and destination, check consent reset and logs, and exercise cancellation. T-020 covers hostile input and unsafe output. A provider receives network metadata even when the text is fully redacted.
