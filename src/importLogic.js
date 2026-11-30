import { db } from './db.js';

// کلیدهای kv که وضعیت موقت همین دستگاه‌اند و از پشتیبان وارد نمی‌شوند
export const LOCAL_KV = ['lastPrune', 'pruneAck', 'retention', 'focusRun', 'breakRun', 'exportNudgeAt', 'lastRecur', 'welcomeHintSeen'];

export const TABLE_LABELS = {
  goals: 'هدف‌ها', goalLogs: 'ثبت هدف‌ها', habits: 'عادت‌ها', habitLogs: 'ثبت عادت‌ها', tasks: 'کارها', focus: 'جلسه‌های تمرکز',
  notes: 'یادداشت‌ها', moods: 'ثبت حال', reviews: 'مرورها', suggestions: 'پیشنهادها', recurring: 'کارهای تکراری', dayTemplates: 'قالب‌های روز', monthSummaries: 'خلاصه‌های ماهانه', habitRevisions: 'تاریخچهٔ عادت‌ها', goalMetrics: 'معیارهای هدف', kv: 'تنظیمات و پروفایل',
};

// بررسی ساختار فایل پشتیبان؛ { ok, error?, backup? }
export function parseBackup(text) {
  let data;
  try {
    data = JSON.parse(text.replace(/^﻿/, ''));
  } catch {
    return { ok: false, error: 'این فایل JSON معتبر نیست.' };
  }
  if (data?.app !== 'evolve' || !data.tables || typeof data.tables !== 'object' || Array.isArray(data.tables)) {
    return { ok: false, error: 'این فایل پشتیبان اِوالو نیست.' };
  }
  if (typeof data.version === 'number' && data.version > db.verno) {
    return { ok: false, error: 'این پشتیبان از نسخهٔ جدیدتری از اپ گرفته شده؛ اپ را به‌روز کن.' };
  }
  for (const [name, rows] of Object.entries(data.tables)) {
    if (!Array.isArray(rows)) return { ok: false, error: `جدول «${name}» در فایل خراب است.` };
    const table = db.tables.find((t) => t.name === name);
    if (!table) continue;
    const keyPath = table.schema.primKey.keyPath;
    const keys = new Set();
    for (const row of rows) {
      const key = row?.[keyPath];
      const validKey = keyPath === 'id' ? Number.isSafeInteger(key) && key > 0 : typeof key === 'string' && key.length > 0;
      if (!validKey || keys.has(key)) return { ok: false, error: `شناسهٔ رکوردهای جدول «${TABLE_LABELS[name]}» نامعتبر یا تکراری است.` };
      keys.add(key);
    }
  }
  return { ok: true, backup: data };
}

const REFERENCE_TABLES = new Map([
  ['goalId', 'goals'], ['habitId', 'habits'], ['afterHabitId', 'habits'],
  ['taskId', 'tasks'], ['recurId', 'recurring'],
]);

function canonicalJSON(value) {
  return JSON.stringify(value, (_, item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return item;
    return Object.fromEntries(Object.keys(item).sort().map((key) => [key, item[key]]));
  });
}

function collectReferences(value, references) {
  if (!value || typeof value !== 'object') return;
  for (const [key, item] of Object.entries(value)) {
    const table = REFERENCE_TABLES.get(key);
    if (table && Number.isSafeInteger(item)) references.get(table).add(item);
    else collectReferences(item, references);
  }
}

export class ImportConflict extends Error {}

async function checkMergeLinks(backup, entries) {
  const references = new Map([...new Set(REFERENCE_TABLES.values())].map((name) => [name, new Set()]));
  for (const entry of entries) collectReferences(entry.write, references);
  for (const [name, ids] of references) {
    if (!ids.size) continue;
    const incoming = new Map((backup.tables[name] ?? []).map((row) => [row.id, row]));
    const current = await db.table(name).bulkGet([...ids]);
    if (current.some((row) => row && canonicalJSON(row) !== canonicalJSON(incoming.get(row.id)))) {
      throw new ImportConflict(`ادغام متوقف شد. بعضی ثبت‌های فایل به شناسه‌هایی در «${TABLE_LABELS[name]}» اشاره می‌کنند که در داده‌های فعلی محتوای دیگری دارند یا تعریفشان در فایل نیست.`);
    }
  }
}

// برنامهٔ ورود: برای هر جدول چه رکوردهایی نوشته می‌شود (بدون نوشتن)
async function plan(backup, { mode }) {
  const known = new Set(db.tables.map((t) => t.name));
  const out = [];
  for (const [name, rows] of Object.entries(backup.tables)) {
    if (!known.has(name)) {
      out.push({ name, inFile: rows.length, write: [], existing: 0, unknown: true });
      continue;
    }
    let list = rows;
    if (name === 'kv') list = list.filter((r) => !LOCAL_KV.includes(r.key));
    let existing = 0;
    if (mode === 'merge') {
      const keyOf = (r) => r[db.table(name).schema.primKey.keyPath];
      const have = await db[name].bulkGet(list.map(keyOf));
      const fresh = list.filter((_, i) => have[i] === undefined);
      existing = list.length - fresh.length;
      list = fresh;
    }
    out.push({ name, inFile: rows.length, write: list, existing });
  }
  if (mode === 'merge') await checkMergeLinks(backup, out);
  return out;
}

export async function previewImport(backup, opts) {
  const p = await db.transaction('r', db.tables, () => plan(backup, opts));
  return p.map(({ name, inFile, write, existing, unknown }) => ({ name, inFile, willAdd: write.length, existing, unknown: !!unknown }));
}

export async function applyImport(backup, opts) {
  return db.transaction('rw', db.tables, async () => {
    const entries = (await plan(backup, opts)).filter((entry) => !entry.unknown);
    for (const { name, write } of entries) {
      if (opts.mode === 'replace') {
        if (name === 'kv') await db.kv.filter((r) => !LOCAL_KV.includes(r.key)).delete();
        else await db[name].clear();
      }
      await db[name].bulkAdd(write);
    }
    return entries.map(({ name, write }) => ({ name, added: write.length }));
  });
}
