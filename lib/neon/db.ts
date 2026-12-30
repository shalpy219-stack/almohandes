import { Pool } from "pg";

// Neon Postgres pool (server only). DATABASE_URL is injected by the
// Vercel Marketplace Neon integration (almohandes-db).
declare global {
  // eslint-disable-next-line no-var
  var __almohandesPool: Pool | undefined;
}

export function getPool(): Pool {
  if (!global.__almohandesPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is not configured.");
    global.__almohandesPool = new Pool({
      connectionString,
      ssl: { rejectUnauthorized: false },
      max: 5,
    });
  }
  return global.__almohandesPool;
}

export async function query<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  const result = await getPool().query(text, params as never[]);
  return result.rows as T[];
}
