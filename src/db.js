import Dexie from 'dexie';
import { useLiveQuery } from 'dexie-react-hooks';

export const db = new Dexie('evolve');

db.version(1).stores({
  goals: '++id,status',
  goalLogs: '++id,goalId,date,[goalId+date]',
  habits: '++id,status',
  habitLogs: '++id,habitId,date,[habitId+date]',
  tasks: '++id,date',
  focus: '++id,date',
  notes: '++id,date',
  moods: '++id,date',
  reviews: '++id,kind,date',
  suggestions: '++id,status,ukey',
  kv: 'key',
});

// v2: نسخه‌بندی تغییر عادت‌ها و معیارهای پیشرفت مهارت (هیچ‌کدام پاک‌سازی نمی‌شوند)
db.version(2).stores({
  habitRevisions: '++id,habitId,ts',
  goalMetrics: '++id,goalId,date,[goalId+dimension]',
});

// v3: کارهای تکراری و قالب روز (تعریف‌اند، پاک‌سازی نمی‌شوند) + ایندکس کارِ ساخته‌شده از تکرار
db.version(3).stores({
  tasks: '++id,date,recurId',
  recurring: '++id,status',
  dayTemplates: '++id',
});

// v4: خلاصهٔ ماهانهٔ عددی؛ کلید = ماه شمسی 'yyyy-mm'
db.version(4).stores({
  monthSummaries: 'month',
});

export async function getKV(key, fallback = undefined) {
  const row = await db.kv.get(key);
  return row ? row.value : fallback;
}

export function setKV(key, value) {
  return db.kv.put({ key, value });
}

// مقدار تا پایان بارگذاری `undefined` است؛ اگر کلید نباشد `fallback` برمی‌گردد
export function useKV(key, fallback) {
  const row = useLiveQuery(() => db.kv.get(key).then((r) => r ?? null), [key], undefined);
  const value = row === undefined ? undefined : row ? row.value : fallback;
  return [value, (v) => setKV(key, v)];
}

export async function exportAll() {
  const out = { app: 'evolve', exportedAt: new Date().toISOString(), version: db.verno, tables: {} };
  await db.transaction('r', db.tables, async () => {
    for (const t of db.tables) out.tables[t.name] = await t.toArray();
  });
  return out;
}

export async function wipeAll() {
  await db.delete();
  await db.open();
}
