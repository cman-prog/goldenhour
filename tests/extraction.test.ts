import { expect, it } from 'vitest';
import { indexOcrLines } from '../src/extract/ocr-lines';
import { extractText, parseEvidence } from '../src/extract/parse';

it('preserves UTF-16 offsets and sends critical values to confirmation', () => {
  const text =
    '🧾 Receipt\nUTR: 069341559227\nAmount paid: ₹३२०.५०\nPaid at: 2026-12-09 14:01\nTo: toy.flute@fakebank';
  const result = extractText(text);
  expect(result.utr).toMatchObject({
    value: '069341559227',
    state: 'needs-confirmation',
    confidence: 1,
  });
  expect(result.amount).toMatchObject({
    value: '320.50',
    state: 'needs-confirmation',
    sourceSpan: {
      kind: 'text',
      start: text.indexOf('३'),
      end: text.indexOf('५०') + 2,
    },
  });
  expect(result.timestamp).toMatchObject({
    value: '2026-12-09T14:01',
    state: 'candidate',
  });
  expect(result.beneficiary.upi).toMatchObject({
    value: 'toy.flute@fakebank',
    state: 'needs-confirmation',
  });
});

it('keeps conflicting readings and preserves distinct evidence contacts', () => {
  const result = extractText(
    'UTR: 069341559227\nUTR: 867841557225\nSuspect: other.toy@fakebank\nTo: toy.flute@fakebank' +
      '\nPhone: 00000-39825\nBeneficiary account: 016901639487\nhttps://toy-flute.invalid/',
  );
  expect(result.utr).toMatchObject({
    value: null,
    state: 'unknown',
    sourceSpan: null,
    candidates: [
      { value: '069341559227', state: 'needs-confirmation' },
      { value: '867841557225', state: 'needs-confirmation' },
    ],
  });
  expect(result.beneficiary.upi.value).toBe('toy.flute@fakebank');
  expect(result.beneficiary.account.value).toBe('016901639487');
  expect(result.phones.map(({ value }) => value)).toEqual(['0000039825']);
  expect(result.urls.map(({ value }) => value)).toEqual([
    'https://toy-flute.invalid/',
  ]);
});

it('keeps unknown and ambiguous fields unfilled', () => {
  const result = extractText(
    'Amount paid: 900\nPayment time: 30 Feb 2026 02:05\nUPI ID: sender@fakebank',
  );
  expect(result.amount).toMatchObject({
    value: null,
    confidence: 0,
    sourceSpan: null,
  });
  expect(result.timestamp.value).toBeNull();
  expect(result.beneficiary.upi.value).toBeNull();
});

it('routes low-confidence OCR detail to confirmation with original image coordinates', () => {
  const { text, locate } = indexOcrLines([
    [
      {
        text: '09',
        confidence: 95,
        bbox: { x0: 7, y0: 8, x1: 16, y1: 20 },
        symbols: [],
      },
      {
        text: 'Dec',
        confidence: 95,
        bbox: { x0: 18, y0: 8, x1: 33, y1: 20 },
        symbols: [],
      },
      {
        text: '2026',
        confidence: 95,
        bbox: { x0: 35, y0: 8, x1: 58, y1: 20 },
        symbols: [],
      },
      {
        text: '15:0l',
        confidence: 64,
        bbox: { x0: 60, y0: 8, x1: 90, y1: 21 },
        symbols: [],
      },
      {
        text: 'IST',
        confidence: 95,
        bbox: { x0: 93, y0: 9, x1: 112, y1: 19 },
        symbols: [],
      },
    ],
  ]);
  expect(parseEvidence(text, locate, true).timestamp).toMatchObject({
    value: '2026-12-09T15:01+05:30',
    confidence: 0.64,
    state: 'needs-confirmation',
    sourceSpan: { kind: 'image', frame: 0, x: 7, y: 8, width: 105, height: 13 },
  });
});
