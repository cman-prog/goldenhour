import { prepareScreenshotExtractor } from './extract/screenshots';

export async function prepareOfflineRelease() {
  const serviceWorker = navigator.serviceWorker;
  if (!serviceWorker) throw new Error('Offline installation unavailable');
  const script = new URL(import.meta.env.BASE_URL + 'sw.js', location.origin);

  if (serviceWorker.controller?.scriptURL !== script.href) {
    const registration = await serviceWorker.register(script);
    const installing = registration.installing ?? registration.waiting;
    if (!registration.active && installing) {
      await new Promise<void>((resolve, reject) => {
        const sync = () => {
          if (
            installing.state === 'activated' ||
            installing.state === 'redundant'
          ) {
            installing.removeEventListener('statechange', sync);
            if (installing.state === 'activated') resolve();
            else reject(new Error('Offline installation failed'));
          }
        };
        installing.addEventListener('statechange', sync);
        sync();
      });
    }
    await serviceWorker.ready;
  }
  await prepareScreenshotExtractor({ installMissing: navigator.onLine });
}
