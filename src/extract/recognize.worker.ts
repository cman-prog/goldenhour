import { createWorker, OEM, PSM } from 'tesseract.js';
import { indexOcrLines } from './ocr-lines';
import { parseEvidence } from './parse';
import type { Extraction } from './types';

export interface RecognitionInput {
  screenshot: Blob;
  workerScript: Blob;
  coreScript: Blob;
  langPath: string;
  languages: { code: string; data: ArrayBuffer }[];
}

export type RecognitionOutput = { result: Extraction } | { failed: true };

const host = self as unknown as {
  addEventListener(
    type: 'message',
    listener: (event: MessageEvent<RecognitionInput>) => void,
  ): void;
  postMessage(output: RecognitionOutput): void;
};

host.addEventListener('message', async ({ data }) => {
  const scriptUrl = URL.createObjectURL(data.workerScript);
  const coreUrl = URL.createObjectURL(data.coreScript);
  const models = data.languages.map(({ code, data: bytes }) => [
    data.langPath + '/' + code + '.traineddata.gz',
    URL.createObjectURL(new Blob([bytes])),
  ]);
  // Tesseract initializes languages by name. Resolve those requests inside its
  // dedicated worker using the prepared blobs and reject any other fetch.
  const launcher = new Blob(
    [
      'const models = new Map(' + JSON.stringify(models) + ');',
      'const readBlob = self.fetch.bind(self);',
      'self.fetch = (url) => models.has(String(url))',
      ' ? readBlob(models.get(String(url))) : Promise.reject(new Error("Unexpected OCR asset"));',
      'importScripts(' + JSON.stringify(scriptUrl) + ');',
    ],
    { type: 'text/javascript' },
  );
  const workerUrl = URL.createObjectURL(launcher);
  let engine: Awaited<ReturnType<typeof createWorker>> | undefined;
  let output: RecognitionOutput = { failed: true };
  try {
    engine = await createWorker(
      data.languages.map(({ code }) => code),
      OEM.LSTM_ONLY,
      {
        workerPath: workerUrl,
        workerBlobURL: false,
        corePath: coreUrl + '#core.js',
        langPath: data.langPath,
        cacheMethod: 'none',
        errorHandler: () => host.postMessage({ failed: true }),
      },
    );
    await engine.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
    const { data: page } = await engine.recognize(
      data.screenshot,
      { rotateAuto: false, rotateRadians: 0 },
      { text: true, blocks: true },
    );
    const lines =
      page.blocks?.flatMap((block) =>
        block.paragraphs.flatMap((paragraph) =>
          paragraph.lines.map((line) => line.words),
        ),
      ) ?? [];
    const { text, locate } = indexOcrLines(lines);
    output = { result: parseEvidence(text, locate, true) };
  } catch {
    // Expose a generic error rather than OCR errors that may contain case data.
  } finally {
    await engine?.terminate();
    for (const url of [
      workerUrl,
      scriptUrl,
      coreUrl,
      ...models.map(([, url]) => url),
    ]) {
      URL.revokeObjectURL(url);
    }
  }
  host.postMessage(output);
});
