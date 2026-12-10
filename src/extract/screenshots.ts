import OcrWorker from './recognize.worker?worker&inline';
import workerPath from 'tesseract.js/dist/worker.min.js?url';
import corePath from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url';
import type { RecognitionInput, RecognitionOutput } from './recognize.worker';
import type { Extraction } from './types';

const cacheName = 'goldenhour-public-ocr-tessdata-fast-4.1.0';
const languages = {
  en: ['eng'],
  hi: ['eng', 'hin'],
  kn: ['eng', 'kan'],
} as const;
const modelCodes = ['eng', 'hin', 'kan'] as const;
type ModelCode = (typeof modelCodes)[number];

export class OcrUnavailableError extends Error {
  constructor() {
    super(
      'OCR assets are unavailable. Prepare them before reading a screenshot.',
    );
    this.name = 'OcrUnavailableError';
  }
}

export interface ScreenshotOptions {
  locale?: keyof typeof languages;
  signal?: AbortSignal;
  /** When attached to a case, return false once it has changed or been deleted. */
  isCurrent?: () => boolean;
}

export interface ScreenshotExtractor {
  extractScreenshot(
    screenshot: Blob,
    options?: ScreenshotOptions,
  ): Promise<Extraction>;
}

function sameOrigin(path: string): string {
  const url = new URL(path, globalThis.location.origin);
  if (url.origin !== globalThis.location.origin)
    throw new OcrUnavailableError();
  return url.href;
}

function assertCurrent({ signal, isCurrent }: ScreenshotOptions): void {
  signal?.throwIfAborted();
  if (isCurrent && !isCurrent())
    throw new DOMException('The extraction is stale', 'AbortError');
}

function runRecognition(
  input: RecognitionInput,
  signal?: AbortSignal,
): Promise<Extraction> {
  signal?.throwIfAborted();
  const worker = new OcrWorker();
  return new Promise((resolve, reject) => {
    const stop = () => {
      signal?.removeEventListener('abort', abort);
      worker.terminate();
    };
    const abort = () => {
      stop();
      reject(
        signal?.reason ??
          new DOMException('Extraction cancelled', 'AbortError'),
      );
    };
    signal?.addEventListener('abort', abort, { once: true });
    worker.onmessage = ({ data }: MessageEvent<RecognitionOutput>) => {
      stop();
      if ('result' in data) resolve(data.result);
      else reject(new Error('Could not read this screenshot'));
    };
    worker.onerror = () => {
      stop();
      reject(new Error('Could not read this screenshot'));
    };
    try {
      worker.postMessage(
        input,
        input.languages.map(({ data }) => data),
      );
    } catch {
      stop();
      reject(new Error('Could not read this screenshot'));
    }
  });
}

// Global to the module so callers share the same one-screenshot limit.
let busy = false;

export async function prepareScreenshotExtractor({
  installMissing = false,
} = {}): Promise<ScreenshotExtractor> {
  const workerUrl = sameOrigin(workerPath);
  const coreUrl = sameOrigin(corePath);
  const langPath = sameOrigin(import.meta.env.BASE_URL + 'ocr');
  const modelUrl = (code: ModelCode) =>
    langPath + '/' + code + '.traineddata.gz';
  const urls = [workerUrl, coreUrl, ...modelCodes.map(modelUrl)];
  let cache: Cache;
  try {
    cache = await caches.open(cacheName);
    const present = await Promise.all(urls.map((url) => cache.match(url)));
    const missing = urls.filter((_, index) => !present[index]);
    if (missing.length) {
      if (!installMissing) throw new OcrUnavailableError();
      await cache.addAll(
        missing.map(
          (url) =>
            new Request(url, {
              credentials: 'omit',
              redirect: 'error',
              referrerPolicy: 'no-referrer',
            }),
        ),
      );
    }
  } catch {
    throw new OcrUnavailableError();
  }

  async function read(url: string): Promise<Response> {
    const response = await cache.match(url);
    if (!response?.ok) throw new OcrUnavailableError();
    return response;
  }

  return {
    async extractScreenshot(screenshot, options = {}) {
      assertCurrent(options);
      if (busy) throw new Error('A screenshot is already being read');
      if (!['image/png', 'image/jpeg'].includes(screenshot.type)) {
        throw new Error('Choose a PNG or JPEG screenshot');
      }
      busy = true;
      try {
        const [workerScript, coreScript, models] = await Promise.all([
          read(workerUrl).then((reply) => reply.blob()),
          read(coreUrl).then((reply) => reply.blob()),
          Promise.all(
            languages[options.locale ?? 'en'].map(async (code) => ({
              code,
              data: await (await read(modelUrl(code))).arrayBuffer(),
            })),
          ),
        ]);
        assertCurrent(options);
        const result = await runRecognition(
          { screenshot, workerScript, coreScript, langPath, languages: models },
          options.signal,
        );
        assertCurrent(options);
        return result;
      } finally {
        busy = false;
      }
    },
  };
}
