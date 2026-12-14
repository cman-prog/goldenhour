import type { Decision } from './case-store';
import type {
  Candidate,
  Extraction,
  Field,
  Transaction,
} from './extract/types';
import type { MessageKey } from './messages';

export interface ReviewField {
  id: string;
  group: number | 'contacts';
  label: MessageKey;
  options: Candidate[];
  value: string | null;
  low: boolean;
}

export function reviewFields(extraction: Extraction): ReviewField[] {
  const details = (tx: Transaction, prefix: string, group: number) => {
    const fields: [MessageKey, Field][] = [
      ['review.reference', tx.utr],
      ['review.amount', tx.amount],
      ['review.dateTime', tx.timestamp],
      ['review.recipientUpi', tx.beneficiary.upi],
      ['review.recipientAccount', tx.beneficiary.account],
      ['review.recipientIfsc', tx.beneficiary.ifsc],
    ];
    return fields.map(([label, field]) => ({
      id: prefix + label,
      group,
      label,
      options: field.candidates,
      value: field.value,
      low: field.candidates.some((candidate) => candidate.confidence < 0.8),
    }));
  };
  const contacts = (items: Candidate[], label: MessageKey) =>
    items.map((item, index) => ({
      id: label + index,
      group: 'contacts' as const,
      label,
      options: [item],
      value: item.value,
      low: item.confidence < 0.8,
    }));
  return [
    ...(extraction.transactions.length
      ? extraction.transactions.flatMap((tx, index) =>
          details(tx, index + ':', index + 1),
        )
      : details(extraction, '', 1)),
    ...contacts(extraction.phones, 'review.phone'),
    ...contacts(extraction.urls, 'review.link'),
  ];
}

export function reviewStatus(
  field: ReviewField,
  decision?: { value: string | null },
): MessageKey {
  if (decision)
    return decision.value === null ? 'common.unknown' : 'review.confirmed';
  return field.options.length || field.value !== null
    ? 'review.unconfirmed'
    : 'common.unknown';
}

export function reviewSummary(
  fields: ReviewField[],
  getDecision: (fieldId: string) => { value: string | null } | undefined,
) {
  let confirmed = 0;
  let total = 0;
  let pending = false;
  for (const field of fields) {
    const decision = getDecision(field.id);
    const status = reviewStatus(field, decision);
    if (status === 'review.confirmed') confirmed++;
    if (status === 'review.unconfirmed') pending = true;
    if (decision?.value != null || field.options.length || field.value !== null)
      total++;
  }
  return { confirmed, total, pending };
}

export function latestDecision(
  decisions: Decision[],
  originalId: string,
  field: string,
): Decision | undefined {
  return decisions.reduce<Decision | undefined>((latest, decision) => {
    if (decision.originalId !== originalId || decision.field !== field)
      return latest;
    if (!latest) return decision;
    const order = (decision.revision ?? 0) - (latest.revision ?? 0);
    return order > 0 || (order === 0 && decision.decidedAt > latest.decidedAt)
      ? decision
      : latest;
  }, undefined);
}
