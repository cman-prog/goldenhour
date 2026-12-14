import PackWorker from './pack.worker?worker&inline';
import type { PackInput } from './build';

export function preparePack(
  input: PackInput,
  signal: AbortSignal,
): Promise<Blob> {
  signal.throwIfAborted();
  const worker = new PackWorker();
  return new Promise((resolve, reject) => {
    function close() {
      signal.removeEventListener('abort', cancel);
      worker.terminate();
    }
    function cancel() {
      close();
      reject(signal.reason);
    }
    function fail() {
      close();
      reject(new Error('Could not prepare pack'));
    }
    signal.addEventListener('abort', cancel, { once: true });
    worker.onmessage = ({ data }: MessageEvent<Blob | null>) => {
      if (!data) {
        fail();
        return;
      }
      close();
      resolve(data);
    };
    worker.onerror = fail;
    worker.onmessageerror = fail;
    try {
      worker.postMessage(input);
    } catch {
      fail();
    }
  });
}

export function downloadPack(blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'goldenhour-evidence.zip';
  try {
    link.click();
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
