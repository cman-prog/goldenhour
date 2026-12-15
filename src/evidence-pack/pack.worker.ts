import { buildPack, type PackInput } from './build';

self.onmessage = async ({ data }: MessageEvent<PackInput>) => {
  try {
    const bytes = await buildPack(data);
    if (!(bytes.buffer instanceof ArrayBuffer))
      throw new Error('Unexpected ZIP buffer');
    const output = new Uint8Array(
      bytes.buffer,
      bytes.byteOffset,
      bytes.byteLength,
    );
    self.postMessage(new Blob([output], { type: 'application/zip' }));
  } catch {
    // Failure messages must never expose evidence details.
    self.postMessage(null);
  }
};
