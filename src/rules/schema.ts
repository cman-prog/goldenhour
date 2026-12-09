export type Institution = 'commercial-bank' | 'payments-bank';
export type TransactionType =
  | 'electronic-banking'
  | 'unauthorised-electronic-banking'
  | 'fraudulent-electronic-banking';

export type RuleValue =
  | { readonly kind: 'text'; readonly text: string }
  | { readonly kind: 'phone'; readonly number: string }
  | { readonly kind: 'url'; readonly url: string }
  | {
      readonly kind: 'window';
      readonly amount: number;
      readonly unit: 'hours';
      readonly starts_after: 'sms-acknowledgement';
    }
  | { readonly kind: 'details'; readonly fields: readonly string[] };

interface RuleBase {
  readonly id: string;
  readonly applies_to: {
    readonly description: string;
    readonly institution?: Institution;
    readonly transaction_type?: TransactionType;
    readonly condition?: string;
  };
  readonly effective_from?: string;
  readonly effective_to?: string;
  readonly expires_on?: string;
  readonly lifecycle?: 'active' | 'review-pending' | 'withdrawn' | 'corrected';
}

export interface VerifiedRule extends RuleBase {
  readonly status: 'verified';
  readonly verification_result: 'pass';
  readonly value: RuleValue;
  readonly source_url: string;
  readonly source_excerpt: string;
  readonly verified_on: string;
  readonly verified_by: 'codex' | 'human-confirmed';
}

interface UnverifiedRule extends RuleBase {
  readonly status: 'unverified';
  readonly verification_result: 'partial' | 'could-not-refetch' | 'fail' | 'not-verified';
  readonly value: null;
  readonly source_url: string | null;
  readonly source_excerpt: string | null;
  readonly verified_on: string | null;
  readonly verified_by: null;
  readonly resolve_hint: string;
}

export type Rule = VerifiedRule | UnverifiedRule;

const required = [
  'id', 'value', 'applies_to', 'source_url', 'source_excerpt', 'verified_on',
  'verified_by', 'status', 'verification_result',
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function isCalendarDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function isHttpsUrl(value: unknown): boolean {
  if (typeof value !== 'string' || !value.startsWith('https://') || /\s/.test(value)) {
    return false;
  }
  try {
    const url = new URL(value);
    return Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}

function isRuleValue(value: unknown): value is RuleValue {
  if (!isRecord(value)) return false;
  switch (value.kind) {
    case 'text':
      return isText(value.text);
    case 'phone':
      return typeof value.number === 'string' && /^\+?[0-9]{3,15}$/.test(value.number);
    case 'url':
      return isHttpsUrl(value.url);
    case 'window':
      return typeof value.amount === 'number' && Number.isSafeInteger(value.amount)
        && value.amount > 0 && value.unit === 'hours'
        && value.starts_after === 'sms-acknowledgement';
    case 'details':
      return Array.isArray(value.fields) && value.fields.length > 0
        && value.fields.every(isText) && new Set(value.fields).size === value.fields.length;
    default:
      return false;
  }
}

function assertRule(value: unknown, location: string): asserts value is Rule {
  const reject = (message: string): never => {
    throw new Error(location + ': ' + message);
  };

  if (!isRecord(value)) throw new Error(location + ': expected a rule object');
  for (const key of required) {
    if (!Object.hasOwn(value, key)) reject('missing ' + key);
  }

  if (!isText(value.id)) reject('invalid id');
  const scope = value.applies_to;
  if (!isRecord(scope) || !isText(scope.description)
    || (scope.institution !== undefined
      && scope.institution !== 'commercial-bank' && scope.institution !== 'payments-bank')
    || (scope.transaction_type !== undefined && ![
      'electronic-banking', 'unauthorised-electronic-banking', 'fraudulent-electronic-banking',
    ].some((type) => type === scope.transaction_type))
    || (scope.condition !== undefined && !isText(scope.condition))) {
    reject('invalid applies_to');
  }

  if (value.status !== 'verified' && value.status !== 'unverified') reject('invalid status');
  if (value.source_url !== null && !isHttpsUrl(value.source_url)) reject('invalid source_url');
  if (value.source_excerpt !== null
    && (!isText(value.source_excerpt) || [...value.source_excerpt].length > 200)) {
    reject('invalid source_excerpt');
  }
  if (value.verified_on !== null && !isCalendarDate(value.verified_on)) reject('invalid verified_on');

  if (value.status === 'verified') {
    if (value.source_url === null) reject('verified rule requires source_url');
    if (value.source_excerpt === null) reject('verified rule requires source_excerpt');
    if (value.verified_on === null) reject('verified rule requires verified_on');
    if (value.verified_by !== 'codex' && value.verified_by !== 'human-confirmed') {
      reject('invalid verified_by');
    }
    if (value.verification_result !== 'pass' || !isRuleValue(value.value)) {
      reject('verified rule requires a passing result and a valid value');
    }
  } else {
    if (value.value !== null || value.verified_by !== null) {
      reject('unverified rule requires null value and verified_by');
    }
    if (!['partial', 'could-not-refetch', 'fail', 'not-verified'].some(
      (result) => result === value.verification_result,
    )) reject('invalid unverified result');
    if (!isText(value.resolve_hint)) reject('unverified rule requires resolve_hint');
  }

  for (const key of ['effective_from', 'effective_to', 'expires_on'] as const) {
    if (value[key] !== undefined && !isCalendarDate(value[key])) reject('invalid ' + key);
  }
  if (isCalendarDate(value.effective_from) && isCalendarDate(value.effective_to)
    && value.effective_to <= value.effective_from) reject('invalid effective interval');

  if (value.lifecycle !== undefined && !['active', 'review-pending', 'withdrawn', 'corrected'].some(
    (state) => state === value.lifecycle,
  )) reject('invalid lifecycle');
  if (value.lifecycle === 'review-pending' && value.status !== 'verified') {
    reject('review-pending requires a previously verified rule');
  }
}

// Both the build-side verifier and the browser loader use this schema.
export function parseRuleFiles(files: Readonly<Record<string, unknown>>): readonly Rule[] {
  const rules: Rule[] = [];
  const ids = new Set<string>();
  for (const [path, input] of Object.entries(files)) {
    if (!Array.isArray(input) || input.length === 0) {
      throw new Error(path + ': expected a nonempty rule array');
    }
    for (const [index, entry] of input.entries()) {
      const id = isRecord(entry) && isText(entry.id) ? entry.id : '#' + (index + 1);
      const location = path + ' [' + id + ']';
      assertRule(entry, location);
      if (ids.has(entry.id)) throw new Error(location + ': duplicate id');
      ids.add(entry.id);
      rules.push(entry);
    }
  }
  if (rules.length === 0) throw new Error('No rule data found');
  return rules;
}
