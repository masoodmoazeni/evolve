import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db, setKV, getKV, exportAll, wipeAll } from '../db.js';
import { addDays, dateKey } from '../util.js';
import { rollupMonths } from '../monthLogic.js';

const NOW = new Date(2026, 5, 15);
const TODAY = dateKey(NOW);

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
});

async function seed() {
  await db.habits.add({ title: 'پیاده‌روی' });
  await db.goals.add({ title: 'هدف', status: 'active' });
  await db.habitLogs.bulkAdd([
    { habitId: 1, date: addDays(TODAY, -400), status: 'done' },
    { habitId: 1, date: addDays(TODAY, -61), status: 'done' },
    { habitId: 1, date: addDays(TODAY, -59), status: 'done' },
  ]);
  await db.tasks.bulkAdd([
    { title: 'قدیمی', date: addDays(TODAY, -90) },
    { title: 'بدون زمان', date: 'someday' },
  ]);
  await setKV('profile', { name: 'نمونه' });
}

describe('نگه‌داری مادام‌العمر', () => {
  it('هیچ رکوردی هرگز خودکار پاک نمی‌شود (حتی قدیمی‌تر از ۶۰ روز)', async () => {
    await seed();
    await rollupMonths(TODAY);
    expect(await db.habitLogs.count()).toBe(3);
    expect(await db.tasks.count()).toBe(2);
    expect(await db.habits.count()).toBe(1);
    expect(await db.goals.count()).toBe(1);
    expect(await getKV('profile')).toEqual({ name: 'نمونه' });
  });
});

describe('exportAll / wipeAll', () => {
  it('همهٔ جدول‌ها را خروجی می‌دهد و wipeAll همه را پاک می‌کند', async () => {
    await seed();
    const out = await exportAll();
    expect(Object.keys(out.tables)).toContain('habitLogs');
    expect(out.tables.habits).toHaveLength(1);
    await wipeAll();
    expect(await db.habits.count()).toBe(0);
    expect(await db.kv.count()).toBe(0);
  });
});
