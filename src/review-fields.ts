import type {
  Candidate,
  Extraction,
  Field,
  Transaction,
} from './extract/types';
import type { MessageKey } from './messages';

export interface ReviewField {
  id: string;
  label: MessageKey;
  options: Candidate[];
  value: string | null;
  low: boolean;
}

export function reviewFields(extraction: Extraction): ReviewField[] {
  const details = (tx: Transaction, prefix: string) => {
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
      label,
      options: field.candidates,
      value: field.value,
      low: field.candidates.some((candidate) => candidate.confidence < 0.8),
    }));
  };
  const contacts = (items: Candidate[], label: MessageKey) =>
    items.map((item, index) => ({
      id: label + index,
      label,
      options: [item],
      value: item.value,
      low: item.confidence < 0.8,
    }));
  return [
    ...(extraction.transactions.length
      ? extraction.transactions.flatMap((tx, index) => details(tx, index + ':'))
      : details(extraction, '')),
    ...contacts(extraction.phones, 'review.phone'),
    ...contacts(extraction.urls, 'review.link'),
  ];
}
