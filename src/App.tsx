import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  addOriginal,
  assertCaseRevision,
  CaseConflict,
  deleteCase,
  observeCase,
  type CaseRecord,
  emptyCase,
  latestDecision,
  loadCase,
  readExportSnapshot,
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
import {
  reviewFields,
  reviewStatus,
  reviewSummary,
  type ReviewField,
} from './review-fields';
import { helplineNeedsReview, resolveRule } from './rules';
import { prepareOfflineRelease } from './offline';
import sampleReceipt from '../evals/demo/sample-receipt.json';
import { downloadPack, preparePack } from './evidence-pack/download';
import { HeroArt, HomeGuidance, HomeIcon } from './home';
import './app.css';

type Screen =
  | 'call'
  | 'language'
  | 'prep'
  | 'edit'
  | 'report'
  | 'other'
  | 'case'
  | 'export'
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
  }).formatToParts(new Date());
  return ['year', 'month', 'day']
    .map((part) => parts.find((entry) => entry.type === part)?.value)
    .join('-');
};

const iconPaths = {
  phone:
    'M7 3H4a1,1 0 0 0-1,1c0,9.4 7.6,17 17,17a1,1 0 0 0 1,-1v-3l-5,-2-2,2a13,13 0 0 1-7,-7l2,-2-2,-5Z',
  evidence:
    'M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9ZM14 3v6h6M8 14h8m-4-4v8',
  prepare:
    'M9 6H6a2 2 0 0 0-2 2v12h16V8a2 2 0 0 0-2-2h-3M9 4h6v4H9ZM8 13l2 2 5-5M8 17h8',
  confirmed: 'M5 12l4 4L19 6',
  pending: 'M12 6v6l4 2M12 2a10,10 0 1 0 0,20 10,10 0 0 0 0,-20Z',
  unknown: 'M5 12h14',
  saved: 'M4 7h16v13H4ZM3 4h18v3H3Zm6 7h6',
};
type IconName = keyof typeof iconPaths;

function Icon({ name }: { name: IconName }) {
  return (
    <svg
      className="ui-icon"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={iconPaths[name]} />
    </svg>
  );
}

function StatusChip({
  tone,
  children,
}: {
  tone: 'confirmed' | 'pending' | 'unknown' | 'saved';
  children: ReactNode;
}) {
  return (
    <span className={'status-chip status-' + tone}>
      <Icon name={tone} />
      {children}
    </span>
  );
}

export function CallAction({
  locale,
  rule,
  primary = true,
  onDial,
  hero = false,
}: {
  locale: Locale;
  rule: ReturnType<typeof resolveRule>;
  primary?: boolean;
  onDial?: () => void;
  hero?: boolean;
}) {
  if (rule.kind !== 'verified' || rule.value?.kind !== 'phone') return null;
  const number = rule.value.number;
  const label = message(locale, 'call.dial', { helpline: number });
  return (
    <>
      <a
        className={
          hero
            ? 'action primary call-hero-action'
            : primary
              ? 'action primary'
              : 'action'
        }
        lang={label.lang}
        href={'tel:' + number}
        onClick={onDial}
      >
        {hero && <Icon name="phone" />}
        {label.text}
      </a>
      {label.fallback && (
        <small>{message(locale, 'common.englishFallback').text}</small>
      )}
    </>
  );
}

const SourceContext = createContext({ source: '', failed: false });

function OriginalEvidence({
  original,
  children,
}: {
  original: Original;
  children: ReactNode;
}) {
  const [source, setSource] = useState('');
  const [failed, setFailed] = useState(false);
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
    <SourceContext.Provider value={{ source, failed }}>
      {children}
    </SourceContext.Provider>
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
  const { source, failed } = useContext(SourceContext);
  const [imageFailed, setImageFailed] = useState(false);
  const [dimensions, setDimensions] = useState<{
    width: number;
    height: number;
  }>();
  const [expanded, setExpanded] = useState(false);
  const from = span?.kind === 'text' ? Math.max(0, span.start - 40) : 0;
  const to = span?.kind === 'text' ? Math.min(source.length, span.end + 40) : 0;
  if (failed || imageFailed) return <p>{unavailable}</p>;
  return (
    <>
      {original.kind === 'image' && source && span?.kind === 'image' && (
        <div className="source-image">
          <img
            src={source}
            alt={alt}
            loading="lazy"
            onError={() => setImageFailed(true)}
            onLoad={(event) => {
              const { naturalWidth: width, naturalHeight: height } =
                event.currentTarget;
              if (width && height) setDimensions({ width, height });
            }}
          />
          {dimensions && (
            <span
              aria-hidden="true"
              className="source-span"
              style={{
                left: (span.x / dimensions.width) * 100 + '%',
                top: (span.y / dimensions.height) * 100 + '%',
                width: (span.width / dimensions.width) * 100 + '%',
                height: (span.height / dimensions.height) * 100 + '%',
              }}
            />
          )}
        </div>
      )}
      {original.kind === 'text' && source && span?.kind === 'text' && (
        <pre dir="auto">
          {from > 0 && '…'}
          {source.slice(from, span.start)}
          <mark>{source.slice(span.start, span.end)}</mark>
          {source.slice(span.end, to)}
          {to < source.length && '…'}
        </pre>
      )}
      <details onToggle={(event) => setExpanded(event.currentTarget.open)}>
        <summary>{describe}</summary>
        {expanded &&
          source &&
          (original.kind === 'image' ? (
            <img src={source} alt={alt} onError={() => setImageFailed(true)} />
          ) : (
            <pre dir="auto">{source}</pre>
          ))}
      </details>
    </>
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
  const [offline, setOffline] = useState<'preparing' | 'ready' | 'unavailable' | null>(null);
  const [languageDraft, setLanguageDraft] = useState<Locale>(initialLocale);
  const [stored, setStored] = useState<Snapshot>(emptyCase);
  const currentCase = useRef<CaseRecord | undefined>(undefined);
  const generation = useRef(0);
  const [removal, setRemoval] = useState<CaseRecord>();
  const [deleting, setDeleting] = useState(false);
  const removing = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const deleteTrigger = useRef<HTMLButtonElement>(null);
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
  const [packSelection, setPackSelection] = useState<string[]>([]);
  const [exporting, setExporting] = useState(false);
  const packJob = useRef<AbortController | null>(null);
  const [reading, setReading] = useState(false);
  const [writing, setWriting] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [dialActivated, setDialActivated] = useState(false);
  const [online, setOnline] = useState(
    () => typeof navigator === 'undefined' || navigator.onLine,
  );
  const job = useRef<AbortController | null>(null);
  const busy = useRef(false);
  const picker = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  const applySnapshot = useCallback((value: Snapshot) => {
    currentCase.current = value.record;
    setStored(value);
  }, []);

  const clearCaseState = useCallback(() => {
    // Discard in-flight results even if a worker or IndexedDB request has already resolved.
    generation.current++;
    job.current?.abort();
    packJob.current?.abort();
    job.current = null;
    packJob.current = null;
    busy.current = false;
    setReading(false);
    setWriting(false);
    setExporting(false);
    setDrafts({});
    setPaste('');
    setPending(undefined);
    setActiveOriginal('');
    setPackSelection([]);
    setContacts({});
    setContactDraft('');
    setRemoval(undefined);
    setNotice(undefined);
    setScreen('call');
  }, []);

  useEffect(() => {
    let live = true;
    const unavailable = () => {
      if (!live) return;
      clearCaseState();
      applySnapshot(emptyCase());
      setStorage('unavailable');
    };
    const refresh = async () => {
      const previous = currentCase.current;
      const atStart = generation.current;
      try {
        const next = await loadCase();
        if (!live || atStart !== generation.current || removing.current) return;
        // A local write can finish while a refresh is reading the previous revision.
        // Read again so a concurrent deletion cannot be missed.
        if (currentCase.current !== previous) {
          void refresh();
          return;
        }
        if (previous && previous.id !== next.record?.id) {
          clearCaseState();
        } else if (previous && previous.revision !== next.record?.revision) {
          // Never silently apply an edit made against a previous revision.
          setDrafts({});
        }
        applySnapshot(next);
        setStorage('ready');
      } catch {
        unavailable();
      }
    };
    const stop = observeCase((record) => {
      const previous = currentCase.current;
      if (removing.current || (!previous && busy.current)) return;
      if (previous?.id !== record?.id || previous?.revision !== record?.revision)
        void refresh();
    }, unavailable);
    const resume = () => {
      if (!document.hidden && !removing.current) void refresh();
    };
    void refresh();
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('pageshow', resume);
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
      stop();
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('pageshow', resume);
      job.current?.abort();
      packJob.current?.abort();
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, [applySnapshot, clearCaseState]);
  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element || !removal) return;
    if (stored.record?.id !== removal.id || stored.record.revision !== removal.revision) {
      setRemoval(undefined);
      setNotice({ key: 'case.deleteChanged' });
      return;
    }
    element.showModal();
    return () => {
      element.close();
      deleteTrigger.current?.focus();
    };
  }, [removal, stored.record?.id, stored.record?.revision]);
  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
    let current = true;
    setOffline('preparing');
    void prepareOfflineRelease().then(
      () => { if (current) setOffline('ready'); },
      () => { if (current) setOffline('unavailable'); },
    );
    return () => { current = false; };
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  useEffect(() => {
    heading.current?.focus();
  }, [screen]);

  const [asOf, setAsOf] = useState(indianDate);
  useEffect(() => {
    // Refresh an open tab at midnight in India or when returning to the app.
    const refresh = () => setAsOf(indianDate());
    const midnight = Date.parse(asOf + 'T00:00:00+05:30') + 86_400_000;
    const timer = window.setTimeout(refresh, Math.max(0, midnight - Date.now()));
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('pageshow', refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('pageshow', refresh);
    };
  }, [asOf]);
  const context = { asOf };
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
  const decided = (id: string, field: string) =>
    latestDecision(stored.decisions, id, field);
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
    packJob.current?.abort();
    setNotice(undefined);
    setDrafts({});
    setScreen(destination);
  };
  const button = (
    key: MessageKey,
    action: () => void,
    primary = false,
    values?: Values,
    disabled = false,
    emphasis: 'standard' | 'quiet' = 'standard',
    icon?: IconName,
    descriptionId?: string,
  ) => (
    <div className="control">
      <button
        type="button"
        className={
          primary
            ? 'action primary'
            : emphasis === 'quiet'
              ? 'action quiet'
              : icon
                ? 'action launch-card'
                : 'action'
        }
        lang={msg(key).lang}
        onClick={action}
        disabled={disabled}
        aria-describedby={descriptionId}
      >
        {icon && <Icon name={icon} />}
        {text(key, values)}
      </button>
      {fallback(key)}
    </div>
  );
  const dialAction = (primary = true, hero = false) => (
    <CallAction
      locale={locale}
      rule={call}
      primary={primary}
      hero={hero}
      onDial={() => setDialActivated(true)}
    />
  );
  const provenance = (rule: ReturnType<typeof resolveRule>) =>
    rule.kind === 'verified' && (
      <p className="provenance">
        {copy('common.verifiedOn', { verifiedDate: rule.verifiedOn })}
        {rule.reviewPending && <> · {copy('common.reviewPending')}</>}
      </p>
    );
  const staleCall = helplineNeedsReview(call, asOf);
  const callSource = call.kind === 'verified' && (
    <div className="home-source">
      <a href={call.sourceUrl} lang={msg('home.officialSource').lang} rel="noreferrer">
        {text('home.officialSource')}
      </a>
      {fallback('home.officialSource')}
    </div>
  );
  const callDetails = staleCall ? (
    <div className="notice helpline-warning" role="status">
      <strong>{copy('call.stale')}</strong>
      {provenance(call)}
      {callSource}
      {screen !== 'report' && alternate && route && (
        onlineRoute ? (
          <a className="action quiet" href={onlineRoute} rel="noreferrer">
            {copy('report.portal')}
          </a>
        ) : (
          <p>{copy('call.internetNeeded')}</p>
        )
      )}
    </div>
  ) : provenance(call);
  const backToCall = () =>
    button('call.title', () => {
      setContactDraft('');
      go('call');
    });
  const clipboard = async (key: MessageKey, value: string) => {
    const atStart = generation.current;
    try {
      await navigator.clipboard.writeText(value);
      if (atStart !== generation.current) return;
      setNotice({ key: 'prep.copiedField', values: { field: msg(key).text } });
    } catch {
      if (atStart === generation.current) setNotice({ key: 'prep.copyFailed' });
    }
  };

  async function handleConflict(error: unknown, key: MessageKey) {
    const atStart = generation.current;
    if (error instanceof CaseConflict) {
      try {
        const next = await loadCase();
        if (atStart !== generation.current) return;
        if (currentCase.current && currentCase.current.id !== next.record?.id) {
          clearCaseState();
        }
        applySnapshot(next);
      } catch {
        if (atStart !== generation.current) return;
        clearCaseState();
        applySnapshot(emptyCase());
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
    const atStart = generation.current;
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
        if (atStart !== generation.current) return;
        applySnapshot(snapshot);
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
      const result = await saveReading(record, input.id, extraction);
      if (atStart !== generation.current) return;
      applySnapshot(result);
      if (!controller.signal.aborted) {
        setDrafts({});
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
      if (job.current === controller) {
        setReading(false);
        setWriting(false);
        busy.current = false;
        job.current = null;
      }
    }
  }

  const rowId = (originalId: string, field: string) =>
    'review-' + originalId + '-' + field;

  function closeDraft(id: string) {
    setDrafts((previous) => {
      const next = { ...previous };
      delete next[id];
      return next;
    });
  }

  async function decide(
    originalId: string,
    field: string,
    value: string | null,
  ) {
    if (!stored.record || busy.current) return;
    busy.current = true;
    setWriting(true);
    setNotice(undefined);
    const id = rowId(originalId, field);
    const atStart = generation.current;
    try {
      const result = await saveDecision(stored.record, originalId, field, value);
      if (atStart !== generation.current) return;
      applySnapshot(result);
      closeDraft(id);
    } catch (error) {
      if (atStart === generation.current) {
        await handleConflict(error, 'common.notSaved');
      }
    } finally {
      if (atStart === generation.current) {
        busy.current = false;
        setWriting(false);
        document.getElementById(id)?.focus();
      }
    }
  }

  function reviewRow(original: Original, field: ReviewField) {
    const id = rowId(original.id, field.id);
    const decision = decided(original.id, field.id);
    const status = reviewStatus(field, decision);
    const value = decision ? decision.value : field.value;
    const draft = drafts[id];
    const selectedSpan =
      field.options.find((item) => item.value === (draft ?? value))
        ?.sourceSpan ?? field.options[0]?.sourceSpan;
    const values = { field: msg(field.label).text };
    const confirmValue = (draft ?? value)?.trim();
    return (
      <article className="review-row" aria-labelledby={id} key={id}>
        <h4 id={id} tabIndex={-1}>
          {copy(field.label)}
        </h4>
        {value && (
          <p className="value" dir="auto">
            {value}
          </p>
        )}
        <div className="review-status" role="status">
          <StatusChip
            tone={
              status === 'review.confirmed'
                ? 'confirmed'
                : status === 'review.unconfirmed'
                  ? 'pending'
                  : 'unknown'
            }
          >
            {text(status)}
          </StatusChip>
          {fallback(status)}
        </div>
        {field.low && status === 'review.unconfirmed' && (
          <p>{copy('review.lowConfidence')}</p>
        )}
        {status === 'review.unconfirmed' &&
          value === null &&
          [...new Set(field.options.map((item) => item.value))].map(
            (option) => (
              <button
                type="button"
                className="action"
                key={option}
                dir="auto"
                disabled={writing}
                onClick={() =>
                  setDrafts((previous) => ({ ...previous, [id]: option }))
                }
              >
                {option}
              </button>
            ),
          )}
        {draft !== undefined && (
          <>
            <label>
              {text('review.editField', values)}
              <input
                autoFocus
                type="text"
                autoComplete="off"
                lang={msg('review.editField').lang}
                value={draft}
                onChange={(event) => {
                  const entered = event.target.value;
                  setDrafts((previous) => ({ ...previous, [id]: entered }));
                }}
              />
            </label>
            {fallback('review.editField')}
          </>
        )}
        <OriginalSource
          original={original}
          span={selectedSpan}
          unavailable={copy('review.sourceUnavailable')}
          describe={copy('review.source')}
          alt={msg('review.source').text}
        />
        <div className="row-actions">
          {confirmValue &&
            (draft !== undefined || status === 'review.unconfirmed') &&
            button(
              'review.confirmField',
              () => void decide(original.id, field.id, confirmValue),
              false,
              values,
              writing,
            )}
          {draft === undefined
            ? button(
                'review.editField',
                () =>
                  setDrafts((previous) => ({ ...previous, [id]: value ?? '' })),
                false,
                values,
                writing,
                'quiet',
              )
            : button(
                'common.cancel',
                () => {
                  closeDraft(id);
                  document.getElementById(id)?.focus();
                },
                false,
                undefined,
                writing,
                'quiet',
              )}
          {(status !== 'common.unknown' || draft !== undefined) &&
            button(
              'review.unknownField',
              () => void decide(original.id, field.id, null),
              false,
              values,
              writing,
              'quiet',
            )}
        </div>
      </article>
    );
  }

  function evidenceReview() {
    const originals = [...stored.originals].sort(
      (a, b) =>
        Number(b.id === activeOriginal) - Number(a.id === activeOriginal),
    );
    const sources = originals.flatMap((original) => {
      const result = stored.readings.find(
        (row) => row.originalId === original.id,
      );
      return result
        ? [{ original, fields: reviewFields(result.extraction) }]
        : [];
    });
    const { confirmed, total } = sources.reduce(
      (aggregate, { original, fields }) => {
        const counts = reviewSummary(fields, (field) =>
          decided(original.id, field),
        );
        return {
          confirmed: aggregate.confirmed + counts.confirmed,
          total: aggregate.total + counts.total,
        };
      },
      { confirmed: 0, total: 0 },
    );
    return (
      <>
        <div className="review-return">
          {button('call.backToReady', () => go('call'), true)}
        </div>
        {total > 0 && (
          <p className="review-progress" role="status">
            {copy('review.progress', {
              confirmed: String(confirmed),
              total: String(total),
            })}
          </p>
        )}
        {sources.length ? (
          sources.map(({ original, fields }) => (
            <OriginalEvidence original={original} key={original.id}>
              <section className="evidence-card">
                <h2>
                  {copy(
                    original.kind === 'image'
                      ? 'intake.screenshot'
                      : 'intake.pastedText',
                  )}
                </h2>
                {[...new Set(fields.map((field) => field.group))].map(
                  (group) => (
                    <section className="review-group" key={group}>
                      <h3>
                        {group === 'contacts'
                          ? copy('review.contactsGroup')
                          : copy('review.transactionGroup', {
                              number: String(group),
                            })}
                      </h3>
                      {fields
                        .filter((field) => field.group === group)
                        .map((field) => reviewRow(original, field))}
                    </section>
                  ),
                )}
              </section>
            </OriginalEvidence>
          ))
        ) : (
          <p>{copy('review.finished')}</p>
        )}
        {button(
          'common.backToCase',
          () => go('case'),
          false,
          undefined,
          false,
          'quiet',
        )}
      </>
    );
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
      {dial && !outOfScope && staleCall && callDetails}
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
    export: 'pack.action',
    intake: 'intake.title',
    review: 'review.listTitle',
  };
  const titleValues =
    screen === 'edit' ? { field: msg(contact).text } : undefined;

  const addEvidence = () =>
    button(
      'case.addEvidence',
      () => {
        setMode('image');
        go('intake');
      },
      true,
      undefined,
      storage !== 'ready',
    );

  async function exportEvidence() {
    const record = stored.record;
    if (!record || !packSelection.length || packJob.current) return;
    const selected = new Set(packSelection);
    const controller = new AbortController();
    packJob.current = controller;
    setNotice(undefined);
    setExporting(true);
    try {
      const fresh = await readExportSnapshot(record);
      const originals = fresh.originals.filter((item) => selected.has(item.id));
      if (originals.length !== selected.size) throw new CaseConflict();
      const blob = await preparePack(
        {
          revision: record.revision,
          originals,
          readings: fresh.readings.filter((item) =>
            selected.has(item.originalId),
          ),
          decisions: fresh.decisions.filter((item) =>
            selected.has(item.originalId),
          ),
        },
        controller.signal,
      );
      await assertCaseRevision(record);
      controller.signal.throwIfAborted();
      downloadPack(blob);
      setNotice({ key: 'pack.started' });
    } catch (error) {
      if (!controller.signal.aborted) {
        if (error instanceof CaseConflict) {
          try {
            const next = await loadCase();
            if (controller.signal.aborted) return;
            if (currentCase.current?.id !== next.record?.id) clearCaseState();
            applySnapshot(next);
          } catch {
            if (controller.signal.aborted) return;
            clearCaseState();
            applySnapshot(emptyCase());
            setStorage('unavailable');
          }
          if (controller.signal.aborted) return;
          setPackSelection([]);
          setNotice({ key: 'pack.changed' });
        } else {
          setNotice({ key: 'pack.failed' });
        }
      }
    } finally {
      if (packJob.current === controller) {
        packJob.current = null;
        setExporting(false);
      }
    }
  }

  async function removeSavedCase() {
    if (!removal || removing.current) return;
    removing.current = true;
    setDeleting(true);
    setNotice(undefined);
    try {
      const next = await deleteCase(removal);
      clearCaseState();
      applySnapshot(next);
      setNotice({ key: 'case.deleted' });
    } catch (error) {
      if (error instanceof CaseConflict) {
        setRemoval(undefined);
        await handleConflict(error, 'case.deleteFailed');
        setNotice({ key: 'case.deleteChanged' });
      } else {
        setNotice({ key: 'case.deleteFailed' });
      }
    } finally {
      removing.current = false;
      setDeleting(false);
    }
  }

  function caseItem(original: Original) {
    const result = stored.readings.find(
      (row) => row.originalId === original.id,
    );
    const summary =
      result &&
      reviewSummary(reviewFields(result.extraction), (field) =>
        decided(original.id, field),
      );
    const label =
      original.kind === 'image' ? 'intake.screenshot' : 'intake.pastedText';
    const status = !summary
      ? 'case.notRead'
      : !summary.total
        ? 'case.noDetails'
        : summary.pending
          ? 'case.needsReview'
          : 'case.reviewed';
    const tone = !summary
      ? 'saved'
      : !summary.total
        ? 'unknown'
        : summary.pending
          ? 'pending'
          : 'confirmed';
    const captionId = 'caption-' + original.id;
    const date = new Date(original.importedAt);
    return (
      <section
        className="case-item"
        key={original.id}
        aria-labelledby={captionId}
      >
        <div id={captionId}>
          <h2>{copy(label)}</h2>
          {Number.isFinite(date.getTime()) && (
            <time dateTime={original.importedAt}>
              {new Intl.DateTimeFormat(locale, {
                dateStyle: 'medium',
                timeStyle: 'short',
              }).format(date)}
            </time>
          )}
        </div>
        <div className="case-status">
          <StatusChip tone={tone}>{text(status)}</StatusChip>
          {fallback(status)}
        </div>
        {summary && summary.total > 0 && (
          <p className="case-progress">
            {copy('review.progress', {
              confirmed: String(summary.confirmed),
              total: String(summary.total),
            })}
          </p>
        )}
        {result
          ? button(
              'case.reviewDetails',
              () => {
                setActiveOriginal(original.id);
                go('review');
              },
              false,
              undefined,
              false,
              'quiet',
              undefined,
              captionId,
            )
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
              'quiet',
              undefined,
              captionId,
            )}
      </section>
    );
  }

  const summary =
    screen === 'call'
      ? stored.readings.reduce(
          (aggregate, reading) => {
            const counts = reviewSummary(
              reviewFields(reading.extraction),
              (fieldId) => decided(reading.originalId, fieldId),
            );
            return {
              confirmed: aggregate.confirmed + counts.confirmed,
              total: aggregate.total + counts.total,
              pending: aggregate.pending || counts.pending,
            };
          },
          { confirmed: 0, total: 0, pending: false },
        )
      : { confirmed: 0, total: 0, pending: false };
  const selectIntakeMethod = (kind: Original['kind']) => {
    setMode(kind);
    setPending(undefined);
    setNotice(undefined);
  };
  const openIntake = (kind: Original['kind']) => {
    selectIntakeMethod(kind);
    go(storage === 'ready' ? 'intake' : 'case');
  };

  return (
    <main className={screen === 'call' ? 'home-page' : undefined}>
      <header className="screen-header">
        <p className="brand">
          {screen === 'call' && (
            <span className="home-brand-mark">
              <HomeIcon name="brand" />
            </span>
          )}
          GoldenHour
        </p>
        {screen === 'call' &&
          button(
            'language.open',
            () => {
              setLanguageDraft(locale);
              go('language');
            },
            false,
            undefined,
            false,
            'quiet',
          )}
      </header>
      {!(screen === 'call' && dial) && (
        <>
          <h1 ref={heading} tabIndex={-1} lang={msg(titles[screen]).lang}>
            {text(titles[screen], titleValues)}
          </h1>
          {fallback(titles[screen])}
        </>
      )}
      {notice && !removal && (
        <p className="notice" role="status">
          {copy(notice.key, notice.values)}
        </p>
      )}

      {screen === 'call' && (
        <>
          {dial ? (
            <section className="home-hero">
              <HeroArt />
              <div className="home-hero-copy">
                <p className="home-eyebrow">{copy('home.start')}</p>
                <h1 ref={heading} tabIndex={-1} lang={msg('call.title').lang}>
                  {text('call.title')}
                </h1>
                {fallback('call.title')}
                <p className="home-reassure">
                  {copy('home.reassure')} {copy('call.noDetailsNeeded')}
                </p>
                <div className="home-call-frame">{dialAction(true, true)}</div>
                {callDetails}
                {!staleCall && callSource}
              </div>
            </section>
          ) : (
            <section className="home-panel">
              {report(false, true)}
              {call.kind === 'source-link' && (
                <div className="home-source">
                  <a
                    href={call.href}
                    lang={msg('home.officialSource').lang}
                    rel="noreferrer"
                  >
                    {text('home.officialSource')}
                  </a>
                  {fallback('home.officialSource')}
                </div>
              )}
            </section>
          )}
          <p className="home-trust">
            <HomeIcon name="lock" />
            {copy('home.trust')}
          </p>
          {offline && (
            <p className="provenance" role="status">
              {copy(
                offline === 'ready' ? 'offline.ready' :
                offline === 'preparing' ? 'offline.preparing' : 'offline.unavailable',
              )}
            </p>
          )}
          <div className="home-layout">
            <HomeGuidance
              locale={locale}
              rules={rules}
              context={context}
              call={call}
            />
            <div className="home-case-stack">
              <section className="home-panel" aria-labelledby="home-case-title">
                <h2 id="home-case-title">{copy('case.title')}</h2>
                {storage === 'loading' ? (
                  <p role="status">{copy('home.loading')}</p>
                ) : storage === 'unavailable' ? (
                  <p>{copy('case.storageUnavailable')}</p>
                ) : stored.originals.length === 0 ? (
                  <p>{copy('case.empty')}</p>
                ) : summary.total > 0 ? (
                  <div className="home-case-progress">
                    <svg
                      className="home-ring"
                      viewBox="0 0 72 72"
                      aria-hidden="true"
                      focusable="false"
                    >
                      <circle
                        cx="36"
                        cy="36"
                        r="29"
                        fill="none"
                        stroke="var(--home-track)"
                        strokeWidth="7"
                      />
                      {summary.confirmed > 0 && (
                        <circle
                          cx="36"
                          cy="36"
                          r="29"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="7"
                          pathLength="100"
                          strokeDasharray={
                            (100 * summary.confirmed) / summary.total + ' 100'
                          }
                          strokeLinecap="round"
                          transform="rotate(-90 36 36)"
                        />
                      )}
                      <text x="36" y="42" textAnchor="middle">
                        {summary.confirmed} / {summary.total}
                      </text>
                    </svg>
                    <div>
                      <p className="home-count">
                        {copy('home.progress', {
                          confirmed: String(summary.confirmed),
                          total: String(summary.total),
                        })}
                      </p>
                      {summary.pending && (
                        <span className="home-attention">
                          <HomeIcon name="attention" />
                          {copy('case.needsReview')}
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  <p>
                    {copy(
                      stored.readings.length ? 'case.noDetails' : 'home.unread',
                    )}
                  </p>
                )}
                {stored.readings.length > 0 &&
                  button('review.listTitle', () => {
                    setActiveOriginal('');
                    go('review');
                  })}
                {stored.originals.length > 0 &&
                  button(
                    'case.savedEvidence',
                    () => go('case'),
                    false,
                    undefined,
                    false,
                    'quiet',
                  )}
              </section>
              <section
                className="home-panel home-evidence"
                aria-labelledby="home-evidence-title"
              >
                <h2 id="home-evidence-title">
                  <span className="home-tile">
                    <Icon name="evidence" />
                  </span>
                  {copy('case.addEvidence')}
                </h2>
                <div className="home-evidence-choices">
                  {button('intake.screenshot', () => openIntake('image'))}
                  {button('intake.pastedText', () => openIntake('text'))}
                </div>
                {button(
                  'demo.action',
                  () => {
                    openIntake('text');
                    setPaste(sampleReceipt.input);
                    setNotice({ key: 'demo.notice' });
                  },
                  false,
                  undefined,
                  storage !== 'ready',
                  'quiet',
                )}
              </section>
            </div>
          </div>
          <div className="launch-utility home-utility">
            {dial &&
              prep.kind === 'verified' &&
              prep.value?.kind === 'details' &&
              button(
                'call.prepare',
                () => go('prep'),
                false,
                undefined,
                false,
                'quiet',
              )}
            {button(
              'call.options',
              () => go('report'),
              false,
              undefined,
              false,
              'quiet',
            )}
            {dial &&
              dialActivated &&
              button(
                'call.didNotConnect',
                () => go('report'),
                false,
                undefined,
                false,
                'quiet',
              )}
          </div>
          <HomeGuidance
            locale={locale}
            rules={rules}
            context={context}
            call={call}
            footer
          />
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
          {callDetails}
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
              {storage === 'ready' && stored.originals.length === 0 ? (
                <div className="case-empty">
                  <Icon name="saved" />
                  <p>{copy('case.empty')}</p>
                  {addEvidence()}
                </div>
              ) : (
                <>
                  {addEvidence()}
                  {stored.originals.length > 0 &&
                    button('pack.action', () => {
                      setPackSelection([]);
                      go('export');
                    })}
                  <div className="case-list">
                    {stored.originals.map(caseItem)}
                  </div>
                  {stored.record && (
                    <div className="control">
                      <button
                        type="button"
                        className="action quiet"
                        lang={msg('case.delete').lang}
                        ref={deleteTrigger}
                        disabled={writing || reading}
                        onClick={() => {
                          setNotice(undefined);
                          setRemoval(stored.record);
                        }}
                      >
                        {text('case.delete')}
                      </button>
                      {fallback('case.delete')}
                    </div>
                  )}
                </>
              )}
              {backToCall()}
            </>
          )}
        </>
      )}

      {removal && (
        <dialog
          ref={dialog}
          className="case-removal"
          aria-labelledby="removal-title"
          aria-describedby="removal-details"
          onCancel={(event) => {
            event.preventDefault();
            if (!deleting) setRemoval(undefined);
          }}
        >
          <h2 id="removal-title">{copy('case.deleteTitle')}</h2>
          <div id="removal-details">
            <p>{copy('case.deleteSummary', {
              date: new Date(removal.createdAt).toLocaleString(locale),
              count: String(stored.originals.length),
            })}</p>
            <p>{copy('case.deleteScope')}</p>
            <p>{copy('case.deleteExternal')}</p>
            <p><strong>{copy('case.deletePermanent')}</strong></p>
          </div>
          {notice && <p className="notice" role="alert">{copy(notice.key)}</p>}
          {button('common.cancel', () => setRemoval(undefined), true, undefined, deleting)}
          {button(
            'case.deleteConfirm',
            () => void removeSavedCase(),
            false,
            undefined,
            deleting,
          )}
          {dial && dialAction(false)}
        </dialog>
      )}

      {screen === 'export' && (
        <>
          <p>{copy('pack.includes')}</p>
          <p>{copy('pack.readable')}</p>
          {storage === 'unavailable' ? (
            <p>{copy('case.storageUnavailable')}</p>
          ) : (
            <>
              <fieldset disabled={exporting}>
                <legend>{copy('pack.selection')}</legend>
                {stored.originals.map((original, index) => {
                  const kind =
                    original.kind === 'image' ? 'intake.screenshot' : 'intake.pastedText';
                  return (
                    <label className="choice control" key={original.id}>
                      <input
                        type="checkbox"
                        checked={packSelection.includes(original.id)}
                        onChange={(event) => {
                          const selected = event.currentTarget.checked;
                          setPackSelection((current) =>
                            selected
                              ? [...current, original.id]
                              : current.filter((id) => id !== original.id),
                          );
                        }}
                      />
                      <span>
                        {copy('pack.item', {
                          item: String(index + 1),
                          kind: msg(kind).text,
                        })}
                        {' · '}
                        <time dateTime={original.importedAt}>
                          {new Date(original.importedAt).toLocaleString(locale)}
                        </time>
                      </span>
                    </label>
                  );
                })}
              </fieldset>
              {exporting ? (
                <>
                  <p role="status">{copy('pack.preparing')}</p>
                  {button(
                    'common.cancel',
                    () => {
                      packJob.current?.abort();
                      setNotice({ key: 'pack.cancelled' });
                    },
                    true,
                  )}
                </>
              ) : (
                button(
                  'pack.download',
                  () => void exportEvidence(),
                  true,
                  undefined,
                  !packSelection.length,
                )
              )}
            </>
          )}
          {button('common.backToCase', () => go('case'))}
          {backToCall()}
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
                  onChange={() => selectIntakeMethod(kind)}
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

      {screen === 'review' && evidenceReview()}
    </main>
  );
}
