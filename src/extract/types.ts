export type SourceSpan =
  | { kind: 'text'; start: number; end: number }
  | {
      kind: 'image';
      frame: number;
      x: number;
      y: number;
      width: number;
      height: number;
    };

export interface Candidate {
  value: string;
  confidence: number;
  sourceSpan: SourceSpan;
  state: 'candidate' | 'needs-confirmation';
}

export interface Field {
  value: string | null;
  confidence: number;
  sourceSpan: SourceSpan | null;
  state: Candidate['state'] | 'unknown';
  candidates: Candidate[];
}

export interface Transaction {
  utr: Field;
  amount: Field;
  timestamp: Field;
  beneficiary: { upi: Field; account: Field; ifsc: Field };
}

export interface Extraction extends Transaction {
  transactions: Transaction[];
  phones: Candidate[];
  urls: Candidate[];
}

export type LocateSource = (
  start: number,
  end: number,
) => { sourceSpan: SourceSpan; confidence: number } | null;
