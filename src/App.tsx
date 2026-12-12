import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  addOriginal,
  CaseConflict,
  emptyCase,
  loadCase,
  saveDecision,
  saveReading,
  type Original,
  type Snapshot,
} from './case-store';
import { extractText, type SourceSpan } from './extract';
import {
  OcrUnavailableError,
  prepareScreenshotExtractor,
} from './extract/screenshots';
import { message, type Locale, type MessageKey, type Values } from './messages';
import { reviewFields } from './review-fields';
import { resolveRule } from './rules';
import './app.css';

type Screen =
  | 'call'
  | 'language'
  | 'prep'
  | 'edit'
  | 'report'
  | 'other'
  | 'case'
  | 'intake'
  | 'review';
const contactKeys = ['prep.name', 'prep.mobile', 'prep.address'] as const;
type Contact = (typeof contactKeys)[number];
type Import = { id: string; kind: Original['kind']; blob: Blob };
type Notice = { key: MessageKey; values?: Values };
const indianDate = () => {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts();
  return ['year', 'month', 'day']
    .map((part) => parts.find((entry) => entry.type === part)?.value)
    .join('-');
};

export function CallAction({
  locale,
  rule,
  primary = true,
}: {
  locale: Locale;
  rule: ReturnType<typeof resolveRule>;
  primary?: boolean;
}) {
  if (rule.kind !== 'verified' || rule.value?.kind !== 'phone') return null;
  const number = rule.value.number;
  const label = message(locale, 'call.dial', { helpline: number });
  return (
    <>
      <a
        className={primary ? 'action primary' : 'action'}
        lang={label.lang}
        href={'tel:' + number}
      >
        {label.text}
      </a>
      {label.fallback && (
        <small>{message(locale, 'common.englishFallback').text}</small>
      )}
    </>
  );
}

function OriginalSource({
  original,
  span,
  describe,
  unavailable,
  alt,
}: {
  original: Original;
  span?: SourceSpan;
  describe: ReactNode;
  unavailable: ReactNode;
  alt: string;
}) {
  const [source, setSource] = useState('');
  const [failed, setFailed] = useState(false);
  const [dimensions, setDimensions] = useState<{
    width: number;
    height: number;
  }>();
  useEffect(() => {
    let current = true;
    if (original.kind === 'text') {
      void original.blob.text().then(
        (text) => {
          if (current) setSource(text);
        },
        () => {
          if (current) setFailed(true);
        },
      );
      return () => {
        current = false;
      };
    }
    const url = URL.createObjectURL(original.blob);
    // A blob URL resolves locally and is revoked when this view closes.
    setSource(url);
    return () => URL.revokeObjectURL(url);
  }, [original]);
  return (
    <details open>
      <summary>{describe}</summary>
      {failed ? (
        <p>{unavailable}</p>
      ) : original.kind === 'image' ? (
        source && (
          <div className="source-image">
            <img
              src={source}
              alt={alt}
              onError={() => setFailed(true)}
              onLoad={(event) => {
                const { naturalWidth: width, naturalHeight: height } =
                  event.currentTarget;
                if (width && height) setDimensions({ width, height });
              }}
            />
            {dimensions && span?.kind === 'image' && (
              <span
                aria-hidden="true"
                className="source-span"
                style={{
                  insetInlineStart: (span.x / dimensions.width) * 100 + '%',
                  top: (span.y / dimensions.height) * 100 + '%',
                  width: (span.width / dimensions.width) * 100 + '%',
                  height: (span.height / dimensions.height) * 100 + '%',
                }}
              />
            )}
          </div>
        )
      ) : span?.kind === 'text' ? (
        <pre dir="auto">
          {source.slice(0, span.start)}
          <mark>{source.slice(span.start, span.end)}</mark>
          {source.slice(span.end)}
        </pre>
      ) : (
        <pre dir="auto">{source}</pre>
      )}
    </details>
  );
}

export function App({
  rules = resolveRule,
  initialLocale = 'en',
}: {
  rules?: typeof resolveRule;
  initialLocale?: Locale;
}) {
  const [screen, setScreen] = useState<Screen>('call');
  const [locale, setLocale] = useState(initialLocale);
  const [languageDraft, setLanguageDraft] = useState<Locale>(initialLocale);
  const [stored, setStored] = useState<Snapshot>(emptyCase);
  const [storage, setStorage] = useState<'loading' | 'ready' | 'unavailable'>(
    'loading',
  );
  const [notice, setNotice] = useState<Notice>();
  const [contacts, setContacts] = useState<Partial<Record<Contact, string>>>(
    {},
  );
  const [contact, setContact] = useState<Contact>('prep.name');
  const [contactDraft, setContactDraft] = useState('');
  const [mode, setMode] = useState<Original['kind']>('image');
  const [paste, setPaste] = useState('');
  const [pending, setPending] = useState<Import>();
  const [activeOriginal, setActiveOriginal] = useState('');
  const [reading, setReading] = useState(false);
  const [writing, setWriting] = useState(false);
  const [correction, setCorrection] = useState<string>();
  const [online, setOnline] = useState(
    () => typeof navigator === 'undefined' || navigator.onLine,
  );
  const job = useRef<AbortController | null>(null);
  const busy = useRef(false);
  const picker = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let live = true;
    void loadCase().then(
      (value) => {
        if (live) {
          setStored(value);
          setStorage('ready');
        }
      },
      () => {
        if (live) setStorage('unavailable');
      },
    );
    try {
      const preference = localStorage.getItem('goldenhour-language');
      if (preference === 'en' || preference === 'hi' || preference === 'kn')
        setLocale(preference);
    } catch {
      /* Language selection remains available in this session. */
    }
    const sync = () => setOnline(navigator.onLine);
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      live = false;
      job.current?.abort();
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, []);
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  useEffect(() => {
    heading.current?.focus();
  }, [screen]);

  const context = { asOf: indianDate() };
  const call = rules('GH-01', context);
  const dial = call.kind === 'verified' && call.value?.kind === 'phone';
  const portal = rules('GH-04', context);
  const route =
    portal.kind === 'verified' && portal.value?.kind === 'url'
      ? portal.value.url
      : null;
  const onlineRoute = online ? route : null;
  const alternate = rules('GH-06', context).kind === 'verified';
  const other = rules('GH-08', context).kind === 'verified';
  const prep = rules('GH-17', context);
  const recent = stored.originals.find((item) => item.id === activeOriginal);
  const results = stored.readings.find(
    (item) => item.originalId === activeOriginal,
  );
  const fields = results ? reviewFields(results.extraction) : [];
  const decided = (id: string, field: string) =>
    stored.decisions.find(
      (item) => item.originalId === id && item.field === field,
    );
  const next = fields.find((field) => !decided(activeOriginal, field.id));
  const msg = (key: MessageKey, values?: Values) =>
    message(locale, key, values);
  const text = (key: MessageKey, values?: Values) => {
    const label = msg(key, values);
    return <span lang={label.lang}>{label.text}</span>;
  };
  const fallback = (key: MessageKey) =>
    msg(key).fallback && <small>{text('common.englishFallback')}</small>;
  const copy = (key: MessageKey, values?: Values) => (
    <>
      {text(key, values)}
      {fallback(key)}
    </>
  );
  const go = (destination: Screen) => {
    job.current?.abort();
    setNotice(undefined);
    setCorrection(undefined);
    setScreen(destination);
  };
  const button = (
    key: MessageKey,
    action: () => void,
    primary = false,
    values?: Values,
    disabled = false,
  ) => (
    <div className="control">
      <button
        type="button"
        className={primary ? 'action primary' : 'action'}
        lang={msg(key).lang}
        onClick={action}
        disabled={disabled}
      >
        {text(key, values)}
      </button>
      {fallback(key)}
    </div>
  );
  const dialAction = (primary = true) => (
    <CallAction locale={locale} rule={call} primary={primary} />
  );
  const provenance = (rule: ReturnType<typeof resolveRule>) =>
    rule.kind === 'verified' && (
      <p>
        {copy('common.verifiedOn', { verifiedDate: rule.verifiedOn })}
        {rule.reviewPending && <> · {copy('common.reviewPending')}</>}
      </p>
    );
  const backToCall = () =>
    button('call.title', () => {
      setContactDraft('');
      go('call');
    });
  const clipboard = async (key: MessageKey, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setNotice({ key: 'prep.copiedField', values: { field: msg(key).text } });
    } catch {
      setNotice({ key: 'prep.copyFailed' });
    }
  };

  async function handleConflict(error: unknown, key: MessageKey) {
    if (error instanceof CaseConflict) {
      try {
        setStored(await loadCase());
      } catch {
        setStorage('unavailable');
      }
      setNotice({ key: 'review.conflict' });
    } else setNotice({ key });
  }

  async function ingest(input: Import, saved = false) {
    if (busy.current || storage !== 'ready') return;
    busy.current = true;
    if (!saved) setPending(input);
    const controller = new AbortController();
    job.current = controller;
    setNotice(undefined);
    let snapshot = stored;
    let failure: MessageKey = 'intake.saveFailed';
    try {
      if (!saved) {
        setWriting(true);
        snapshot = await addOriginal(
          stored.record,
          input.id,
          input.kind,
          input.blob,
        );
        setStored(snapshot);
        setPending(undefined);
        setPaste('');
      }
      setWriting(false);
      if (controller.signal.aborted) return;
      const record = snapshot.record;
      if (!record) return;
      setActiveOriginal(input.id);
      failure =
        input.kind === 'image' ? 'intake.unreadable' : 'common.notSaved';
      let extraction;
      if (input.kind === 'image') {
        setReading(true);
        const extractor = await prepareScreenshotExtractor();
        extraction = await extractor.extractScreenshot(input.blob, {
          locale,
          signal: controller.signal,
          isCurrent: () =>
            job.current === controller && !controller.signal.aborted,
        });
      } else extraction = extractText(await input.blob.text());
      if (controller.signal.aborted) return;
      setWriting(true);
      failure = 'common.notSaved';
      setStored(await saveReading(record, input.id, extraction));
      if (!controller.signal.aborted) {
        setCorrection(undefined);
        setScreen('review');
      }
    } catch (error) {
      if (controller.signal.aborted) return;
      if (error instanceof OcrUnavailableError) {
        setMode('text');
        setNotice({ key: 'intake.ocrUnavailable' });
      } else {
        await handleConflict(error, failure);
      }
    } finally {
      setReading(false);
      setWriting(false);
      busy.current = false;
      if (job.current === controller) job.current = null;
    }
  }

  async function decide(value: string | null) {
    if (!next || !stored.record || busy.current) return;
    busy.current = true;
    setWriting(true);
    setNotice(undefined);
    try {
      setStored(
        await saveDecision(stored.record, activeOriginal, next.id, value),
      );
      setCorrection(undefined);
    } catch (error) {
      await handleConflict(error, 'common.notSaved');
    } finally {
      busy.current = false;
      setWriting(false);
    }
  }

  const report = (outOfScope = false, fromLaunch = false) => (
    <>
      {!dial && !outOfScope && <p>{copy('call.ruleUnavailable')}</p>}
      {onlineRoute && (outOfScope ? other : alternate) ? (
        <>
          <div className="control">
            <a
              className="action primary"
              href={onlineRoute}
              rel="noreferrer"
              lang={msg('report.portal').lang}
            >
              {text('report.portal')}
            </a>
            {fallback('report.portal')}
          </div>
          {provenance(portal)}
        </>
      ) : (
        <>
          <p>
            {copy(
              !online && route
                ? 'call.internetNeeded'
                : outOfScope
                  ? 'report.otherUnavailable'
                  : 'call.noRoute',
            )}
          </p>
          {button(
            outOfScope ? 'common.back' : 'common.backToCase',
            () => go(outOfScope ? 'report' : 'case'),
            true,
          )}
        </>
      )}
      {dial && !outOfScope && dialAction(false)}
      {!outOfScope &&
        other &&
        button('report.otherCybercrime', () => go('other'))}
      {!fromLaunch &&
        button('common.back', () => go(outOfScope ? 'report' : 'call'))}
    </>
  );

  const titles: Record<Screen, MessageKey> = {
    call: dial ? 'call.title' : 'report.title',
    language: 'language.title',
    prep: 'prep.title',
    edit: 'prep.editField',
    report: 'report.title',
    other: 'report.otherTitle',
    case: 'case.title',
    intake: 'intake.title',
    review: 'review.title',
  };
  const titleValues =
    screen === 'edit' ? { field: msg(contact).text } : undefined;

  return (
    <main>
      <header>
        <p className="brand">GoldenHour</p>
      </header>
      <h1 ref={heading} tabIndex={-1} lang={msg(titles[screen]).lang}>
        {text(titles[screen], titleValues)}
      </h1>
      {fallback(titles[screen])}
      {notice && (
        <p className="notice" role="status">
          {copy(notice.key, notice.values)}
        </p>
      )}

      {screen === 'call' && (
        <>
          {dial ? (
            <>
              {dialAction()}
              {button('language.open', () => {
                setLanguageDraft(locale);
                go('language');
              })}
              <p>{copy('call.noDetailsNeeded')}</p>
              {provenance(call)}
              {prep.kind === 'verified' &&
                prep.value?.kind === 'details' &&
                button('call.prepare', () => go('prep'))}
              {button('call.options', () => go('report'))}
              {button('call.didNotConnect', () => go('report'))}
              {button('case.open', () => go('case'))}
            </>
          ) : (
            <>
              {report(false, true)}
              {button('language.open', () => {
                setLanguageDraft(locale);
                go('language');
              })}
            </>
          )}
        </>
      )}

      {screen === 'language' && (
        <>
          <fieldset aria-label={msg('language.title').text}>
            {(['en', 'hi', 'kn'] as const).map((code) => (
              <label className="choice" key={code} lang={code}>
                <input
                  type="radio"
                  name="locale"
                  value={code}
                  checked={languageDraft === code}
                  onChange={() => setLanguageDraft(code)}
                />
                {message(code, `language.${code}`).text}
              </label>
            ))}
          </fieldset>
          {button(
            'language.apply',
            () => {
              setLocale(languageDraft);
              go('call');
              try {
                localStorage.setItem('goldenhour-language', languageDraft);
              } catch {
                setNotice({ key: 'common.notSaved' });
              }
            },
            true,
          )}
          {button('common.back', () => go('call'))}
        </>
      )}

      {screen === 'prep' && (
        <>
          {dial
            ? dialAction()
            : button('call.options', () => go('report'), true)}
          {provenance(call)}
          {provenance(prep)}
          <p>{copy('prep.temporary')}</p>
          <ul className="groups">
            {contactKeys.map((key) => (
              <li key={key}>
                <h2>{copy(key)}</h2>
                <p dir="auto">{contacts[key] || copy('common.notProvided')}</p>
                {button(
                  'prep.editField',
                  () => {
                    setContact(key);
                    setContactDraft(contacts[key] ?? '');
                    go('edit');
                  },
                  false,
                  { field: msg(key).text },
                )}
                {contacts[key] &&
                  button(
                    'prep.copyField',
                    () => void clipboard(key, contacts[key]!),
                    false,
                    { field: msg(key).text },
                  )}
              </li>
            ))}
            <li>
              <h2>{copy('prep.transaction')}</h2>
              {stored.readings.length === 0 && (
                <p>{copy('common.notProvided')}</p>
              )}
              {stored.readings.map((row) => (
                <div key={row.originalId} className="transaction">
                  {reviewFields(row.extraction)
                    .filter(
                      (field) =>
                        field.label !== 'review.phone' &&
                        field.label !== 'review.link',
                    )
                    .map((field) => {
                      const decision = decided(row.originalId, field.id);
                      const value = decision?.value;
                      return (
                        <div key={field.id}>
                          <h3>{copy(field.label)}</h3>
                          <p dir="auto">
                            {value ||
                              copy(
                                !decision && field.options.length
                                  ? 'review.unconfirmed'
                                  : 'common.unknown',
                              )}
                          </p>
                          {value &&
                            button(
                              'prep.copyField',
                              () => void clipboard(field.label, value),
                              false,
                              { field: msg(field.label).text },
                            )}
                        </div>
                      );
                    })}
                  {button('case.reviewDetails', () => {
                    setActiveOriginal(row.originalId);
                    go('review');
                  })}
                </div>
              ))}
            </li>
          </ul>
          {button('common.back', () => go('call'))}
        </>
      )}

      {screen === 'edit' && (
        <>
          <label>
            {text(contact)}
            <input
              lang={msg(contact).lang}
              type={contact === 'prep.mobile' ? 'tel' : 'text'}
              value={contactDraft}
              autoComplete="off"
              onChange={(event) => setContactDraft(event.target.value)}
            />
          </label>
          {fallback(contact)}
          <p>{copy('prep.temporary')}</p>
          {button(
            'prep.saveDetail',
            () => {
              setContacts({ ...contacts, [contact]: contactDraft.trim() });
              setContactDraft('');
              go('prep');
            },
            true,
          )}
          {button('common.cancel', () => {
            setContactDraft('');
            go('prep');
          })}
          {backToCall()}
        </>
      )}

      {screen === 'report' && report()}
      {screen === 'other' && report(true)}

      {screen === 'case' && (
        <>
          {storage === 'unavailable' ? (
            <>
              <p>{copy('case.storageUnavailable')}</p>
              {button('call.title', () => go('call'), true)}
            </>
          ) : (
            <>
              {stored.originals.length === 0 && <p>{copy('case.empty')}</p>}
              {button(
                'case.addEvidence',
                () => {
                  setMode('image');
                  go('intake');
                },
                true,
                undefined,
                storage !== 'ready',
              )}
              {stored.originals.map((original) => (
                <section className="transaction" key={original.id}>
                  <p>
                    {copy(
                      original.kind === 'image'
                        ? 'intake.screenshot'
                        : 'intake.pastedText',
                    )}
                  </p>
                  {stored.readings.some((row) => row.originalId === original.id)
                    ? button('case.reviewDetails', () => {
                        setActiveOriginal(original.id);
                        go('review');
                      })
                    : button(
                        'common.tryAgain',
                        () => {
                          setMode(original.kind);
                          setScreen('intake');
                          void ingest(original, true);
                        },
                        false,
                        undefined,
                        writing || reading,
                      )}
                </section>
              ))}
              {backToCall()}
            </>
          )}
        </>
      )}

      {screen === 'intake' && (
        <>
          <fieldset
            className="methods"
            aria-label={msg('intake.title').text}
            disabled={reading || writing}
          >
            {(['image', 'text'] as const).map((kind) => (
              <label className="choice" key={kind}>
                <input
                  type="radio"
                  name="method"
                  checked={kind === mode}
                  onChange={() => {
                    setMode(kind);
                    setPending(undefined);
                    setNotice(undefined);
                  }}
                />
                {text(
                  kind === 'image' ? 'intake.screenshot' : 'intake.pastedText',
                )}
              </label>
            ))}
          </fieldset>
          {(msg('intake.screenshot').fallback ||
            msg('intake.pastedText').fallback) && (
            <small>{text('common.englishFallback')}</small>
          )}
          <p>{copy('intake.localSave')}</p>
          <p>{copy('intake.sharedProfile')}</p>
          <input
            type="file"
            accept="image/png,image/jpeg"
            hidden
            ref={picker}
            aria-label={msg('intake.chooseScreenshot').text}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = '';
              if (file)
                void ingest({
                  id: crypto.randomUUID(),
                  kind: 'image',
                  blob: file,
                });
            }}
          />
          {reading ? (
            <>
              <p role="status">{copy('intake.processing')}</p>
              {button(
                'intake.cancelReading',
                () => {
                  job.current?.abort();
                  setNotice({ key: 'intake.interrupted' });
                },
                true,
              )}
            </>
          ) : pending ? (
            button(
              'common.tryAgain',
              () => void ingest(pending),
              true,
              undefined,
              writing,
            )
          ) : mode === 'image' ? (
            button(
              'intake.chooseScreenshot',
              () => picker.current?.click(),
              true,
              undefined,
              writing,
            )
          ) : (
            <>
              <label>
                {text('intake.pasteLabel')}
                <textarea
                  lang={msg('intake.pasteLabel').lang}
                  rows={4}
                  value={paste}
                  onChange={(event) => setPaste(event.target.value)}
                />
              </label>
              {fallback('intake.pasteLabel')}
              {button(
                'intake.useText',
                () => {
                  if (!paste.trim()) {
                    setNotice({ key: 'intake.emptyText' });
                    return;
                  }
                  void ingest({
                    id: crypto.randomUUID(),
                    kind: 'text',
                    blob: new Blob([paste], {
                      type: 'text/plain;charset=utf-8',
                    }),
                  });
                },
                true,
                undefined,
                writing,
              )}
            </>
          )}
          {online && !reading && !writing && (
            <>
              <a
                className="action"
                href="./prepare.html"
                lang={msg('intake.prepare').lang}
              >
                {text('intake.prepare')}
              </a>
              {fallback('intake.prepare')}
            </>
          )}
          {button('common.back', () => go('case'))}
          {backToCall()}
        </>
      )}

      {screen === 'review' && (
        <>
          {next ? (
            <>
              <h2 aria-live="polite">{copy(next.label)}</h2>
              {next.options.length || next.value ? (
                <p>{copy('review.unconfirmed')}</p>
              ) : (
                <p>{copy('review.noCandidate')}</p>
              )}
              {next.low && <p>{copy('review.lowConfidence')}</p>}
              {next.value && (
                <p className="value" dir="auto">
                  {next.value}
                </p>
              )}
              {!next.value &&
                [...new Set(next.options.map((option) => option.value))].map(
                  (option) => (
                    <button
                      type="button"
                      className="action"
                      key={option}
                      dir="auto"
                      onClick={() => setCorrection(option)}
                    >
                      {option}
                    </button>
                  ),
                )}
              <label>
                {text('review.editValue')}
                <input
                  lang={msg('review.editValue').lang}
                  type="text"
                  autoComplete="off"
                  value={correction ?? next.value ?? ''}
                  onChange={(event) => setCorrection(event.target.value)}
                />
              </label>
              {fallback('review.editValue')}
              {recent ? (
                <OriginalSource
                  key={recent.id}
                  original={recent}
                  span={
                    next.options.find(
                      (item) => item.value === (correction ?? next.value),
                    )?.sourceSpan ?? next.options[0]?.sourceSpan
                  }
                  unavailable={copy('review.sourceUnavailable')}
                  describe={copy('review.source')}
                  alt={msg('review.source').text}
                />
              ) : (
                <p>{copy('review.sourceUnavailable')}</p>
              )}
              {(correction ?? next.value)?.trim()
                ? button(
                    'review.confirm',
                    () => void decide((correction ?? next.value)!.trim()),
                    true,
                    undefined,
                    writing,
                  )
                : button(
                    'review.more',
                    () => void decide(null),
                    true,
                    undefined,
                    writing,
                  )}
              {(correction ?? next.value)?.trim() &&
                button(
                  'review.keepUnknown',
                  () => void decide(null),
                  false,
                  undefined,
                  writing,
                )}
            </>
          ) : (
            <>
              <p>{copy('review.finished')}</p>
              {button('call.prepare', () => go('prep'), true)}
            </>
          )}
          {button('common.backToCase', () => go('case'))}
          {backToCall()}
        </>
      )}
    </main>
  );
}
