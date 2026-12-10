# Extraction and seed baseline

Pasted text goes straight to the deterministic parser. The screenshot extractor accepts a PNG or JPEG blob. It recognises the unscaled, unrotated image and passes the recognised lines to the same parser. Text spans use UTF-16 offsets into the original text. Image spans bound the contributing glyphs in frame 0 at the original pixel scale.

The output is a set of candidates for review. Transaction references, amounts and recipient identifiers always require confirmation. Other fields require confirmation when their confidence is below 0.8. Likely OCR digit substitutions reduce confidence. Unsupported or conflicting readings leave the field unknown and retain any candidates. Phone numbers and URLs describe evidence and cannot supply reporting actions.

## Preparing screenshot recognition

Call the browser extraction module's preparation function during public asset installation or retry, with the option to install missing assets. It loads the OCR module and prepares the worker, bundled WASM and all three language models in Cache Storage. The worker starts on the first screenshot. In a loaded shell, reopening the prepared cache does not require a connection. Recognition reads those bytes into the workers. If an asset is missing, it returns an unavailable state. Only an explicit preparation attempt can download replacement bytes.

The case layer retains the original blob and owns the durable confirmation. It can cancel a recognition using an abort signal and provide a predicate that identifies the current case revision. The extractor checks that predicate before delivering a result and runs one screenshot at a time.

The engine is pinned to Tesseract.js 6.0.1. The models are from the official [Tesseract fast model release](https://github.com/tesseract-ocr/tessdata_fast/tree/65727574dfcd264acbb0c3e07860e4e9e9b22185), tagged 4.1.0 and licensed under Apache 2.0. The repository stores gzip-compressed copies of the original English, Hindi and Kannada models in [public/ocr](../public/ocr/). The assets total approximately 4.6 MiB compressed. Hindi and Kannada recognition each include the English model for mixed-script receipts.

## Baseline

Run the seed eval with the project command in [AGENTS.md](../AGENTS.md). Scoring compares exact values and preserves transaction order. The per-field report shows the populated count because some fields have only one positive seed. Unknown values and empty lists are scored as labelled. The measured floors in [thresholds.json](../evals/thresholds.json) are only ratcheted upward. Fix failures in the extraction path and preserve the hand-labelled expectations.

The seed suite uses text, including simulated OCR noise. Its exact-match scores measure parsing. The Playwright extraction test separately checks a synthetic screenshot, model startup after disconnection, cancellation, missing cache data and network silence. Device memory and OCR accuracy across real screenshot layouts and scripts remain unmeasured.
