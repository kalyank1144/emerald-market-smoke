// @ts-check
import { SUPABASE_CA } from "./supabase-ca.mjs";

/**
 * Which Postgres this app talks to. Shared by `src/lib/db.ts` (runtime) and
 * `scripts/migrate.mjs` (deploy).
 *
 * `DATABASE_URL` wins when set. Otherwise use the names the Supabase integration
 * on Vercel fills in: `POSTGRES_URL` is the pooled address for the running site,
 * `POSTGRES_URL_NON_POOLING` is the session address that schema changes need.
 */

/**
 * Supabase signs its server certificate with its own root, which Node does not
 * know. Always encrypt and check against that root. SSL settings inside the
 * address would override this in `pg`, so they are removed.
 * @param {string} url
 * @returns {{ connectionString: string, ssl?: { ca: string, rejectUnauthorized: true } }}
 */
function connection(url) {
  if (!/\.supabase\.(com|co)[:/]/.test(url)) return { connectionString: url };
  const [base, query = ""] = url.split("?", 2);
  const params = new URLSearchParams(query);
  for (const key of [...params.keys()]) {
    if (key.startsWith("ssl") || key === "uselibpqcompat") params.delete(key);
  }
  const rest = params.toString();
  return {
    connectionString: rest ? `${base}?${rest}` : base,
    ssl: { ca: SUPABASE_CA, rejectUnauthorized: true },
  };
}

/**
 * @param {Record<string, string | undefined>} env
 * @param {...string} names
 */
function firstConnection(env, ...names) {
  for (const name of names) {
    const value = env[name]?.trim();
    if (value) return connection(value);
  }
  return undefined;
}

/** @param {Record<string, string | undefined>} [env] */
export function runtimeDatabase(env = process.env) {
  return firstConnection(env, "DATABASE_URL", "POSTGRES_URL");
}

/** @param {Record<string, string | undefined>} [env] */
export function migrationDatabase(env = process.env) {
  return firstConnection(env, "DATABASE_URL", "POSTGRES_URL_NON_POOLING", "POSTGRES_URL");
}
