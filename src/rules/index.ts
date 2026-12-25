import { isCalendarDate, parseRuleFiles } from './schema';
import type { Institution, RuleValue, TransactionType } from './schema';

export type { RuleValue } from './schema';

export interface RuleContext {
  /** Current date in India, formatted as YYYY-MM-DD. */
  readonly asOf: string;
  /** Transaction date in India, when known. */
  readonly transactionDate?: string;
  readonly institution?: Institution;
  readonly transactionTypes?: readonly TransactionType[];
  readonly conditions?: readonly string[];
  /** Allow an official reference when context cannot establish applicability. */
  readonly includeSourceForInapplicable?: boolean;
}

export type RuleResolution =
  | {
      readonly kind: 'verified';
      readonly value: RuleValue;
      readonly sourceUrl: string;
      readonly verifiedOn: string;
      readonly reviewPending: boolean;
    }
  | { readonly kind: 'source-link'; readonly href: string }
  | { readonly kind: 'unavailable' };

// HR-2: This interval is a product choice, not a sourced fact or a reporting deadline.
const HELPLINE_REVIEW_INTERVAL_DAYS = 30;

export function helplineNeedsReview(rule: RuleResolution, asOf: string): boolean {
  if (rule.kind !== 'verified' || rule.value.kind !== 'phone') return false;
  const ageDays = (Date.parse(asOf) - Date.parse(rule.verifiedOn)) / 86_400_000;
  return ageDays >= HELPLINE_REVIEW_INTERVAL_DAYS;
}

export function createRuleLoader(files: Readonly<Record<string, unknown>>) {
  const rules = new Map(parseRuleFiles(files).map((rule) => [rule.id, rule]));

  return function resolveRule(id: string, context: RuleContext): RuleResolution {
    const rule = rules.get(id);
    if (!rule || !isCalendarDate(context.asOf)) return { kind: 'unavailable' };

    if (rule.lifecycle === 'withdrawn' || rule.lifecycle === 'corrected'
      || (rule.expires_on && context.asOf >= rule.expires_on)) {
      return { kind: 'unavailable' };
    }

    const sourceOnly = (): RuleResolution =>
      rule.source_url && rule.verification_result !== 'fail'
        ? { kind: 'source-link', href: rule.source_url }
        : { kind: 'unavailable' };
    const inapplicable = (): RuleResolution =>
      context.includeSourceForInapplicable ? sourceOnly() : { kind: 'unavailable' };

    const { institution, transaction_type, condition } = rule.applies_to;
    if ((institution && context.institution !== institution)
      || (transaction_type && !context.transactionTypes?.includes(transaction_type))
      || (condition && !context.conditions?.includes(condition))) {
      return inapplicable();
    }

    if (rule.effective_from || rule.effective_to) {
      const { transactionDate } = context;
      if (!isCalendarDate(transactionDate) || transactionDate > context.asOf
        || (rule.effective_from && transactionDate < rule.effective_from)
        || (rule.effective_to && transactionDate >= rule.effective_to)) {
        return inapplicable();
      }
    }

    if (rule.status === 'unverified') {
      // A failed source is never an actionable fallback. A partial or unfetched
      // primary source can be shown as a reference, never as a reporting route.
      return sourceOnly();
    }

    return {
      kind: 'verified',
      value: rule.value,
      sourceUrl: rule.source_url,
      verifiedOn: rule.verified_on,
      reviewPending: rule.lifecycle === 'review-pending',
    };
  };
}

export const resolveRule = createRuleLoader(
  import.meta.glob('../../data/rules/*.json', { eager: true, import: 'default' }),
);
