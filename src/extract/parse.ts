import type {
  Candidate,
  Extraction,
  Field,
  LocateSource,
  Transaction,
} from './types';

const lowConfidence = 0.8;
const months = [
  'jan',
  'feb',
  'mar',
  'apr',
  'may',
  'jun',
  'jul',
  'aug',
  'sep',
  'oct',
  'nov',
  'dec',
];
const numericOcr = /^[0-9OlI]+$/;
const recognisedDigits = /[०-९೦-೯]/gu;

function asciiDigits(text: string): string {
  return text.replace(recognisedDigits, (digit) =>
    String(digit.charCodeAt(0) - (digit < '೦' ? 0x0966 : 0x0ce6)),
  );
}

function repairDigits(text: string): string {
  return text.replace(/O/g, '0').replace(/[lI]/g, '1');
}

function decimal(raw: string): string | null {
  const [whole, precision = ''] = raw.split('.');
  if (
    !/^(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})*,\d{3})$/.test(whole) ||
    !/^\d{0,2}$/.test(precision) ||
    raw.split('.').length > 2
  )
    return null;
  return (
    whole.replaceAll(',', '').replace(/^0+(?=\d)/, '') +
    '.' +
    precision.padEnd(2, '0')
  );
}

const amountPattern =
  /(?:^|\|)[ \t]*(?:(?:amount(?: debited| paid| transferred)?|debited amount|purchase amount|डेबिट राशि|भुगतान राशि|राशि|ಪಾವತಿ ಮೊತ್ತ|ಮೊತ್ತ)[ \t]*(?:[:=][ \t]*)?|(?:\d+[.)]\s*)?(?:UPI|card|NEFT)\s+(?:debit|payment)\s+)(?:₹|INR\b|Rs\.?)[ \t]*([0-9OlI]+(?:[,.][0-9OlI]+)*)(?![\dOlI.,])/dgim;
const referencePattern =
  /(?:^|\|)[^\S\r\n]*(?:(?:upi\s+)?transaction\s+(?:id(?:\s*\(utr\))?|reference(?: number)?)|(?:card\s+)?(?:upi\s+)?(?:utr|reference)(?:\s+(?:no\.?|number))?|card transaction reference|numeric reference(?:\s*\(\d+\s+digits\))?|संदर्भ संख्या|ಉಲ್ಲೇಖ ಸಂಖ್ಯೆ)\s*[:=]\s*([A-Z0-9]+(?:[- ][A-Z0-9]+)*)(?=\s*(?:$|\|))/dgim;
const receiptReferencePattern =
  /^[ \t]*(?:(?:upi[ \t]+)?(?:utr|reference)|txn[ \t]+ref(?:erence)?|बैंक संदर्भ संख्या|ಬ್ಯಾಂಕ್ ಉಲ್ಲೇಖ ಸಂಖ್ಯೆ)[ \t]*(?:[:=][ \t]*)?([A-Z0-9]+(?:[- ][A-Z0-9]+)*)(?=[ \t]*$)/dgimu;
const wrappedUtrPattern =
  /^[ \t]*utr(?:[ \t]*\/[ \t]*bank reference)?[ \t]*[:=][ \t]*([0-9OlI]{2,10}[ \t]*\r?\n[ \t]*[0-9OlI]{2,10})(?=[ \t]*$)/dgim;
const recipientUpiPattern =
  /(?:^|\|)[^\S\r\n]*(?:recipient(?:\s+upi(?:\s+id)?)?|beneficiary(?:\s+upi(?:\s+id)?)?|payee(?:\s+upi(?:\s+id)?)?|paid to|to|प्राप्तकर्ता(?: की UPI ID)?|ಸ್ವೀಕರಿಸುವವರ UPI ID)\s*[:=]\s*([a-z0-9][a-z0-9._-]*@[a-z0-9][a-z0-9.-]*[a-z0-9])(?=[^\w@.-]|$)/dgim;
const recipientAccountPattern =
  /(?:^|\|)[^\S\r\n]*(?:recipient|beneficiary|payee)\s+(?:bank\s+)?(?:account|a\/c)(?:\s+(?:number|no\.?))?\s*[:=]\s*([0-9OlI]+(?:[ -][0-9OlI]+)*)(?=\s*(?:$|\|))/dgim;
const recipientIfscPattern =
  /(?:^|\|)[^\S\r\n]*(?:recipient|beneficiary|payee)\s+ifsc(?: code)?\s*[:=]\s*([A-Z]{4}[0O][A-Z0-9]{6})(?![A-Z0-9])/dgim;
const bankTransferHeader = /^[ \t]*(?:NEFT|IMPS)[ \t]+transfer\b/i;
const bankBeneficiaryBlock =
  /^[ \t]*(?:beneficiary|recipient)[ \t]*:[^\r\n]+\r?\n/i;
const bankAccountLine =
  /[ \t]*(?:bank[ \t]+)?(?:account|a\/c)(?:[ \t]+(?:number|no\.?))?[ \t]*[:=][ \t]*/i;
const bankAccountValue = /[0-9OlI]+(?:[ -][0-9OlI]+)*/;
const bankAccountPattern = new RegExp(
  String.raw`${bankBeneficiaryBlock.source}${bankAccountLine.source}(${bankAccountValue.source})(?=[ \t]*$)`,
  'dgim',
);
const bankIfscPattern = new RegExp(
  String.raw`${bankBeneficiaryBlock.source}(?:${bankAccountLine.source}${bankAccountValue.source}[ \t]*\r?\n)?[ \t]*IFSC(?: code)?[ \t]*[:=][ \t]*([A-Z]{4}[0O][A-Z0-9]{6})(?![A-Z0-9])`,
  'dgim',
);
const receiptHeader =
  /^[ \t]*(?:UPI (?:payment|transfer)|wallet transfer|card purchase|NEFT transfer|IMPS transfer|payment complete\b|UPI भुगतान सफल|UPI ಪಾವತಿ ಯಶಸ್ವಿಯಾಗಿದೆ)(?=[ \t\r\n]|$)/iu;
const chatPayment =
  /^(?:[^:\r\n]{1,40}:[ \t]*)?(?:I (?:sent|paid|transferred)|(?:the |my )?receipt (?:says|shows))[ \t]+/im;
const amountDigits = /[0-9OlI]+(?:[,.][0-9OlI]+)*(?![\dOlI.,])/i;
const currency = /(?:₹|INR\b|Rs\.?)[ \t]*/i;
const chatAmount = `${chatPayment.source}${currency.source}`;

const upiAddress = /[a-z0-9][a-z0-9._-]*@[a-z0-9][a-z0-9.-]*[a-z0-9]/i;
const upiValue = `(${upiAddress.source})(?=[^\\w@.-]|$|\\.(?=[ \\t]*$))`;
const receiptUpiPattern = new RegExp(
  String.raw`^[ \t]*(?:paid to|recipient|beneficiary|payee|to|प्राप्तकर्ता|ಸ್ವೀಕರಿಸುವವರು)[ \t]*:[^\r\n]+\r?\n[ \t]*(?:upi(?:[ \t]+(?:id|आईडी|ಐಡಿ))?|vpa)[ \t]*(?:[:=][ \t]*)?${upiValue}`,
  'dgimu',
);
const chatRecipient = /[ \t]+to[ \t]+/i;
const chatAmountAndRecipient = `${chatAmount}${amountDigits.source}${chatRecipient.source}`;
const chatUpiPattern = new RegExp(
  `${chatAmountAndRecipient}${upiValue}`,
  'dgim',
);
const chatAmountPattern = new RegExp(
  `${chatAmount}(${amountDigits.source})(?=${chatRecipient.source}${upiAddress.source})`,
  'dgim',
);
const chatReferenceLabel =
  /(?:ref(?:erence)?|(?:upi[ \t]+)?transaction[ \t]+(?:id|reference))[ \t]*(?:[:=][ \t]*)?/i;
const chatReferenceValue = /[A-Z0-9]+(?:-[A-Z0-9]+)*/i;
const localizedMonths = [
  ['जनवरी', 'ಜನವರಿ'],
  ['फ़रवरी', 'फरवरी', 'ಫೆಬ್ರವರಿ'],
  ['मार्च', 'ಮಾರ್ಚ್'],
  ['अप्रैल', 'ಏಪ್ರಿಲ್'],
  ['मई', 'ಮೇ'],
  ['जून', 'ಜೂನ್'],
  ['जुलाई', 'ಜುಲೈ'],
  ['अगस्त', 'ಆಗಸ್ಟ್'],
  ['सितंबर', 'सितम्बर', 'ಸೆಪ್ಟೆಂಬರ್'],
  ['अक्टूबर', 'ಅಕ್ಟೋಬರ್'],
  ['नवंबर', 'नवम्बर', 'ನವೆಂಬರ್'],
  ['दिसंबर', 'दिसम्बर', 'ಡಿಸೆಂಬರ್'],
];
const monthWord = `[a-z]{3,9}|${localizedMonths.flat().join('|')}`;
const dateTimeText = new RegExp(
  String.raw`(?:[0-9OlI]{1,2}[ /-]+(?:${monthWord}|[0-9OlI]{1,2})[ /-]+[0-9OlI]{4}|[0-9OlI]{4}-[0-9OlI]{2}-[0-9OlI]{2})[T, ]+[0-9OlI]{1,2}:[0-9OlI]{2}(?::[0-9OlI]{2})?(?:[ \t]*[AP]M)?(?:[ \t]*(?:IST|UTC|Z|[+-]\d{2}:?\d{2}))?`,
  'iu',
);
const chatReferencePattern = new RegExp(
  String.raw`${chatAmountAndRecipient}${upiAddress.source}(?:[ \t]+at[ \t]+${dateTimeText.source}[;,][ \t]*|,[ \t]*)${chatReferenceLabel.source}(${chatReferenceValue.source})(?=[.,; \t]|$)`,
  'dgimu',
);
const dateTimeValue = `(${dateTimeText.source})(?=[^\\p{L}\\d:]|$)`;
const timestampPattern = new RegExp(
  String.raw`(?:^|\|)[ \t]*(?:(?:paid(?: at| on)?|payment time|purchase time|date\s*/\s*time|transaction (?:date(?: and time)?|time)|लेन-देन का समय|ವಹಿವಾಟಿನ ಸಮಯ)[ \t]*(?:[:=][ \t]*)?)?${dateTimeValue}`,
  'dgimu',
);
// OCR can omit the gap between a debited amount and its payment date.
const mergedTimestampPattern = new RegExp(
  String.raw`^[ \t]*(?:amount (?:debited|paid)|debited amount)[ \t]*(?:[:=][ \t]*)?${currency.source}${amountDigits.source}[ \t]*paid (?:at|on)[ \t]*[:=]?[ \t]*${dateTimeValue}`,
  'dgimu',
);
const receiptTimestampPattern = new RegExp(
  String.raw`^[ \t]*(?:date(?: and time)?|time|तारीख और समय|ದಿನಾಂಕ ಮತ್ತು ಸಮಯ)[ \t]*(?:[:=][ \t]*)?${dateTimeValue}`,
  'dgimu',
);
const chatTimestampPattern = new RegExp(
  String.raw`${chatAmountAndRecipient}${upiAddress.source}(?:[ \t]+at[ \t]+|,[ \t]*(?:ref(?:erence)?[ \t]+[A-Z0-9-]+,[ \t]*)?)${dateTimeValue}`,
  'dgimu',
);

const timestampParts = new RegExp(
  String.raw`^([0-9OlI]{1,4})[ /-]+(${monthWord}|[0-9OlI]{1,2})[ /-]+([0-9OlI]{1,4})[T, ]+([0-9OlI]{1,2}):([0-9OlI]{2})(?::([0-9OlI]{2}))?(?:[ \t]*([AP]M))?(?:[ \t]*(IST|UTC|Z|[+-]\d{2}:?\d{2}))?$`,
  'iu',
);

function timestamp(raw: string, ocr: boolean): string | null {
  const parts = timestampParts.exec(raw);
  if (!parts) return null;
  const [, first, middle, last, hour, minute, second, meridiem, zone] = parts;
  const number = (word: string) => Number(ocr ? repairDigits(word) : word);
  const isoOrder = first.length === 4;
  const year = isoOrder ? first : last;
  const month = numericOcr.test(middle)
    ? number(middle)
    : /^[a-z]{3,}$/i.test(middle)
      ? months.indexOf(middle.toLowerCase().slice(0, 3)) + 1
      : localizedMonths.findIndex((names) => names.includes(middle)) + 1;
  const day = number(isoOrder ? last : first);
  let hr = number(hour);
  if (meridiem) {
    if (hr < 1 || hr > 12) return null;
    hr = (hr % 12) + (meridiem.toUpperCase() === 'PM' ? 12 : 0);
  }
  const min = number(minute);
  const sec = second === undefined ? 0 : number(second);
  if (
    ![hr, min, sec].every(Number.isInteger) ||
    hr > 23 ||
    min > 59 ||
    sec > 59
  )
    return null;
  const yyyy = ocr ? repairDigits(year) : year;
  const pad = (n: number) => String(n).padStart(2, '0');
  const date = yyyy + '-' + pad(month) + '-' + pad(day);
  const checked = new Date(date);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(checked.getTime()) ||
    checked.toISOString().slice(0, 10) !== date
  )
    return null;
  const offset =
    zone
      ?.toUpperCase()
      .replace(/^IST$/, '+05:30')
      .replace(/^UTC$/, 'Z')
      .replace(/^([+-]\d{2})(\d{2})$/, '$1:$2') ?? '';
  if (
    offset.length > 1 &&
    (Number(offset.slice(1, 3)) > 23 || Number(offset.slice(4)) > 59)
  )
    return null;
  return (
    date +
    'T' +
    pad(hr) +
    ':' +
    pad(min) +
    (second === undefined && !zone ? '' : ':' + pad(sec)) +
    offset
  );
}

function unknown(candidates: Candidate[] = []): Field {
  return {
    value: null,
    confidence: 0,
    sourceSpan: null,
    state: 'unknown',
    candidates,
  };
}

function field(candidates: Candidate[]): Field {
  if (new Set(candidates.map(({ value }) => value)).size !== 1)
    return unknown(candidates);
  const preferred = candidates.reduce((best, next) =>
    next.confidence > best.confidence ? next : best,
  );
  return { ...preferred, candidates };
}

function scan(
  text: string,
  pattern: RegExp,
  locate: LocateSource,
  normalize: (raw: string, start: number) => string | null,
  critical = false,
  noisy: (raw: string) => boolean = () => false,
): Candidate[] {
  const candidates: Candidate[] = [];
  for (const match of text.matchAll(pattern)) {
    const [start, end] = match.indices![1];
    const raw = match[1];
    const value = normalize(raw, start);
    if (value === null) continue;
    const source = locate(start, end);
    if (!source) continue;
    const confidence = noisy(raw)
      ? Math.min(source.confidence, 0.7)
      : source.confidence;
    candidates.push({
      value,
      confidence,
      sourceSpan: source.sourceSpan,
      state:
        critical || confidence < lowConfidence
          ? 'needs-confirmation'
          : 'candidate',
    });
  }
  return candidates;
}

function parseTransaction(
  text: string,
  locate: LocateSource,
  ocr: boolean,
): Transaction {
  const receipt = receiptHeader.test(text);
  const repair = (raw: string) => (ocr ? repairDigits(raw) : raw);
  const noisy = (raw: string) => ocr && /[OlI]/.test(raw);
  const bankTransfer = bankTransferHeader.test(text);
  const wrappedStarts = new Set<number>();
  const wrappedReferences =
    ocr && /^[ \t]*UPI\b/i.test(text)
      ? scan(
          text,
          wrappedUtrPattern,
          locate,
          (raw, start) => {
            const compact = repair(raw.replace(/\s/g, ''));
            // Only rejoin an isolated continuation of a UPI reference.
            if (!/^\d{12}$/.test(compact)) return null;
            wrappedStarts.add(start);
            return compact;
          },
          true,
          () => true,
        )
      : [];
  return {
    utr: field([
      ...wrappedReferences,
      ...[
        referencePattern,
        ...(receipt ? [receiptReferencePattern] : []),
        chatReferencePattern,
      ].flatMap((pattern) =>
        scan(
          text,
          pattern,
          locate,
          (raw, start) => {
            if (wrappedStarts.has(start)) return null;
            const compact = raw.replaceAll(' ', '');
            if (!/^[A-Z0-9-]{5,35}$/i.test(compact) || !/\d/.test(compact))
              return null;
            return ocr && numericOcr.test(compact) ? repair(compact) : compact;
          },
          true,
          (raw) => numericOcr.test(raw.replaceAll(' ', '')) && noisy(raw),
        ),
      ),
    ]),
    amount: field(
      [amountPattern, chatAmountPattern].flatMap((pattern) =>
        scan(text, pattern, locate, (raw) => decimal(repair(raw)), true, noisy),
      ),
    ),
    timestamp: field(
      [
        timestampPattern,
        ...(receipt ? [receiptTimestampPattern] : []),
        ...(ocr ? [mergedTimestampPattern] : []),
        chatTimestampPattern,
      ].flatMap((pattern) =>
        scan(
          text,
          pattern,
          locate,
          (raw) => timestamp(raw, ocr),
          true,
          (raw) => noisy(raw.replace(/[a-z]{3,}/gi, '')),
        ),
      ),
    ),
    beneficiary: {
      upi: field(
        [
          recipientUpiPattern,
          ...(receipt ? [receiptUpiPattern] : []),
          chatUpiPattern,
        ].flatMap((pattern) => scan(text, pattern, locate, (raw) => raw, true)),
      ),
      account: field(
        [
          recipientAccountPattern,
          ...(bankTransfer ? [bankAccountPattern] : []),
        ].flatMap((pattern) =>
          scan(
            text,
            pattern,
            locate,
            (raw) => {
              const value = repair(raw.replace(/[ -]/g, ''));
              return /^\d{6,22}$/.test(value) ? value : null;
            },
            true,
            noisy,
          ),
        ),
      ),
      ifsc: field(
        [
          recipientIfscPattern,
          ...(bankTransfer ? [bankIfscPattern] : []),
        ].flatMap((pattern) =>
          scan(
            text,
            pattern,
            locate,
            (raw) => {
              const value = raw.toUpperCase();
              return value[4] === '0'
                ? value
                : ocr
                  ? value.slice(0, 4) + '0' + value.slice(5)
                  : null;
            },
            true,
            (raw) => noisy(raw[4]),
          ),
        ),
      ),
    },
  };
}

export function parseEvidence(
  original: string,
  locate: LocateSource = (start, end) => ({
    sourceSpan: { kind: 'text', start, end },
    confidence: 1,
  }),
  ocr = false,
): Extraction {
  const text = asciiDigits(original);
  // Only explicit transaction boundaries justify pairing fields across lines.
  const starts = [
    ...text.matchAll(/^\s*\d+[.)][ \t]+(?:UPI|card|NEFT)\b/gim),
  ].map((match) => match.index);
  const transactions =
    starts.length < 2
      ? []
      : starts.map((start, index) =>
          parseTransaction(
            text.slice(start, starts[index + 1]),
            (left, right) => locate(start + left, start + right),
            ocr,
          ),
        );
  const single = parseTransaction(transactions.length ? '' : text, locate, ocr);
  const phones = scan(
    text,
    /(?:\b(?:phone|mobile|contact|call log)(?:[ \t]+[^:\n]{0,36})?[ \t]*:|\b(?:call|text|reach)(?:(?: me| us)? at)?\b|\b(?:message|contact)[ \t]+[\w ]{1,30}?[ \t]+(?:on|at)\b|\b(?:backup (?:line|number)|or (?:supervisor|manager))\b|\bfor [^\r\n,]{0,30}\bsupport(?: only)?,[ \t]+use\b|कॉल लॉग में|फ़ोन(?: नंबर)?\s*:|ಮೊಬೈಲ್ ಸಂಖ್ಯೆ\s*:)\s*(\+?\d(?:[ \t-]?\d){9,14})(?![ \t-]?\d)/dgiu,
    locate,
    (raw) => raw.replace(/[ \t-]/g, ''),
  );
  const urls = scan(
    original,
    /(https?:\/\/[^\s<>"'\u0964\u0965]*[^\s<>"'\u0964\u0965.,;!?)\]])/dgiu,
    locate,
    (raw) => (URL.canParse(raw) ? raw : null),
  );
  return { ...single, transactions, phones, urls };
}

export function extractText(text: string): Extraction {
  return parseEvidence(text);
}
