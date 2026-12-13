import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { prepareScreenshotExtractor } from './extract/screenshots';
import { Text, type Locale } from './messages';
import './app.css';

function Preparation() {
  const [state, setState] = useState<'idle' | 'busy' | 'ready' | 'error'>(
    'idle',
  );
  let locale: Locale = 'en';
  try {
    const saved = localStorage.getItem('goldenhour-language');
    if (saved === 'kn' || saved === 'hi') locale = saved;
  } catch {
    /* The public setup route can use English without storage. */
  }
  const t = (id: Parameters<typeof Text>[0]['id']) => (
    <Text locale={locale} id={id} />
  );
  return (
    <main lang={locale}>
      <h1>{t('intake.prepare')}</h1>
      {locale !== 'en' && <small>{t('common.englishFallback')}</small>}
      {state === 'busy' && <p role="status">{t('intake.preparing')}</p>}
      {state === 'error' && <p role="status">{t('intake.ocrUnavailable')}</p>}
      {state === 'ready' ? (
        <>
          <p role="status">{t('intake.prepared')}</p>
          <a className="action primary" href="./">
            {t('call.title')}
          </a>
        </>
      ) : (
        <>
          <button
            className="action primary"
            type="button"
            disabled={state === 'busy'}
            onClick={async () => {
              setState('busy');
              try {
                await prepareScreenshotExtractor({ installMissing: true });
                await navigator.serviceWorker.register(
                  new URL('sw.js', window.location.href),
                );
                await navigator.serviceWorker.ready;
                setState('ready');
              } catch {
                setState('error');
              }
            }}
          >
            {t(state === 'error' ? 'common.tryAgain' : 'intake.prepare')}
          </button>
          <a className="action" href="./">
            {t('call.title')}
          </a>
        </>
      )}
    </main>
  );
}

const root = document.getElementById('root');
if (root) createRoot(root).render(<Preparation />);
