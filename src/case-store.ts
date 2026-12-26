import Dexie, { liveQuery, type Table } from 'dexie';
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
  originals.sort((a, b) => a.importedAt.localeCompare(b.importedAt) || a.id.localeCompare(b.id));
  return { record, originals, readings, decisions };
}

export const loadCase = () =>
  db.transaction('r', tables, async () => snapshot(await newest()));

// Observe only the current case header. Dexie propagates committed changes between tabs.
export function observeCase(onChange: (record?: CaseRecord) => void, onError: () => void) {
  const subscription = liveQuery(newest).subscribe({ next: onChange, error: onError });
  return () => subscription.unsubscribe();
}

async function checked(expected?: CaseRecord) {
  const actual = await newest();
  if (expected?.id !== actual?.id || expected?.revision !== actual?.revision) {
    throw new CaseConflict();
  }
  return actual;
}

export async function deleteCase(expected: CaseRecord) {
  return db.transaction('rw', tables, async () => {
    // A repeated request for a removed case must never select its successor.
    if (!(await db.cases.get(expected.id))) return snapshot(await newest());
    await checked(expected);
    await db.cases.delete(expected.id);
    for (const table of [db.originals, db.readings, db.decisions]) {
      await table.where('caseId').equals(expected.id).delete();
    }
    return snapshot(await newest());
  });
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

export const readExportSnapshot = (expected: CaseRecord) =>
  db.transaction('r', tables, async () => snapshot(await checked(expected)));

export async function assertCaseRevision(expected: CaseRecord) {
  await db.transaction('r', db.cases, () => checked(expected));
}

export { latestDecision } from './review-fields';
