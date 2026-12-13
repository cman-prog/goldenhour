import Dexie, { type Table } from 'dexie';
import type { Extraction } from './extract/types';

export interface CaseRecord {
  id: string;
  revision: number;
  createdAt: string;
}

export interface Original {
  id: string;
  caseId: string;
  kind: 'image' | 'text';
  blob: Blob;
  importedAt: string;
}

interface Reading {
  originalId: string;
  caseId: string;
  extraction: Extraction;
}

export interface Decision {
  id: string;
  caseId: string;
  originalId: string;
  field: string;
  value: string | null;
  decidedAt: string;
  revision?: number;
}

export interface Snapshot {
  record?: CaseRecord;
  originals: Original[];
  readings: Reading[];
  decisions: Decision[];
}

export const emptyCase = (): Snapshot => ({
  originals: [],
  readings: [],
  decisions: [],
});
export class CaseConflict extends Error {}

class CaseDatabase extends Dexie {
  declare cases: Table<CaseRecord, string>;
  declare originals: Table<Original, string>;
  declare readings: Table<Reading, string>;
  declare decisions: Table<Decision, string>;

  constructor() {
    super('goldenhour-cases');
    this.version(1).stores({
      cases: 'id,createdAt',
      originals: 'id,caseId',
      readings: 'originalId,caseId',
      decisions: 'id,caseId,[caseId+originalId+field]',
    });
  }
}

const db = new CaseDatabase();
const tables = [db.cases, db.originals, db.readings, db.decisions];
const newest = () => db.cases.orderBy('createdAt').last();

async function snapshot(record: CaseRecord | undefined): Promise<Snapshot> {
  if (!record) return emptyCase();
  const [originals, readings, decisions] = await Promise.all([
    db.originals.where('caseId').equals(record.id).toArray(),
    db.readings.where('caseId').equals(record.id).toArray(),
    db.decisions.where('caseId').equals(record.id).toArray(),
  ]);
  return { record, originals, readings, decisions };
}

export const loadCase = () =>
  db.transaction('r', tables, async () => snapshot(await newest()));

async function checked(expected?: CaseRecord) {
  const actual = await newest();
  if (expected?.id !== actual?.id || expected?.revision !== actual?.revision) {
    throw new CaseConflict();
  }
  return actual;
}

async function advance(record: CaseRecord) {
  const next = { ...record, revision: record.revision + 1 };
  await db.cases.put(next);
  return snapshot(next);
}

export async function addOriginal(
  expected: CaseRecord | undefined,
  id: string,
  kind: Original['kind'],
  blob: Blob,
) {
  return db.transaction('rw', tables, async () => {
    const actual = await checked(expected);
    const now = new Date().toISOString();
    const record = actual ?? {
      id: crypto.randomUUID(),
      revision: 0,
      createdAt: now,
    };
    await db.originals.add({
      id,
      caseId: record.id,
      kind,
      blob,
      importedAt: now,
    });
    return advance(record);
  });
}

export async function saveReading(
  expected: CaseRecord,
  originalId: string,
  extraction: Extraction,
) {
  return db.transaction('rw', tables, async () => {
    await checked(expected);
    if ((await db.originals.get(originalId))?.caseId !== expected.id)
      throw new CaseConflict();
    await db.readings.put({ originalId, caseId: expected.id, extraction });
    return advance(expected);
  });
}

export async function saveDecision(
  expected: CaseRecord,
  originalId: string,
  field: string,
  value: string | null,
) {
  return db.transaction('rw', tables, async () => {
    await checked(expected);
    if ((await db.readings.get(originalId))?.caseId !== expected.id)
      throw new CaseConflict();
    await db.decisions.add({
      id: crypto.randomUUID(),
      caseId: expected.id,
      originalId,
      field,
      value,
      decidedAt: new Date().toISOString(),
      revision: expected.revision + 1,
    });
    return advance(expected);
  });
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
