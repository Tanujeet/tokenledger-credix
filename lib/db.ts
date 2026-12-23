import { Pool } from 'pg';
import type { Line } from './engine';

let pool: Pool | undefined;
let initialized: Promise<unknown> | undefined;
export async function database() {
  if (!process.env.DATABASE_URL) throw new Error('Database is unavailable');
  pool ??= new Pool({connectionString:process.env.DATABASE_URL});
  initialized ??= pool.query(`
    CREATE TABLE IF NOT EXISTS reports (id uuid PRIMARY KEY, lines jsonb NOT NULL);
    CREATE TABLE IF NOT EXISTS leads (
      report uuid REFERENCES reports(id), email text, company text, role text, spend text,
      PRIMARY KEY (report,email)
    );
    CREATE TABLE IF NOT EXISTS quotas (bucket text PRIMARY KEY, used integer NOT NULL, expires timestamptz NOT NULL);
  `).catch(error => { initialized = undefined; throw error; });
  await initialized;
  return pool;
}

export async function takeQuota(bucket: string, max: number, window: number) {
  const db = await database();
  const now = Date.now();
  const end = new Date((Math.floor(now/window)+1)*window);
  await db.query('DELETE FROM quotas WHERE expires <= now()');
  const result = await db.query(
    'INSERT INTO quotas VALUES ($1,1,$2) ON CONFLICT (bucket) DO UPDATE SET used=quotas.used+1 WHERE quotas.used < $3 RETURNING used',
    [bucket+':'+end.toISOString(),end,max],
  );
  return result.rowCount === 1;
}

export async function getReport(id: string): Promise<Line[] | undefined> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  const db = await database();
  return (await db.query('SELECT lines FROM reports WHERE id::text=$1',[id])).rows[0]?.lines;
}
