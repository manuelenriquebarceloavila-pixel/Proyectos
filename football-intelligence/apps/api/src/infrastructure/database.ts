import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL;

export const databasePool = connectionString
  ? new Pool({
      connectionString,
      max: Number(process.env.DB_POOL_MAX ?? 10),
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000
    })
  : null;

export async function checkDatabase(): Promise<boolean> {
  if (!databasePool) return false;
  await databasePool.query("SELECT 1");
  return true;
}
