// @ts-check
/**
 * Which Postgres this app talks to. Shared by `src/lib/db.ts` (runtime) and
 * `scripts/migrate.mjs` (deploy).
 *
 * `DATABASE_URL` wins when set. Otherwise use the names the Supabase integration
 * on Vercel fills in: `POSTGRES_URL` is the pooled address for the running site,
 * `POSTGRES_URL_NON_POOLING` is the session address that schema changes need.
 */

/**
 * Supabase addresses copied from its dashboard carry no `sslmode`, and `pg` would
 * then connect in the clear, so always ask for encryption. Supabase also signs its
 * own certificate, which `pg` 8 rejects under `sslmode=require` unless told to use
 * the standard Postgres meaning: encrypt, without checking who signed it.
 * An explicit `verify-ca` or `verify-full` is left alone.
 * @param {string} url
 * @returns {string}
 */
function withSupabaseSsl(url) {
  if (!/\.supabase\.(com|co)[:/]/.test(url)) return url;
  const [base, query = ""] = url.split("?", 2);
  const params = new URLSearchParams(query);
  if (params.get("sslmode")?.startsWith("verify-")) return url;
  params.set("sslmode", "require");
  params.set("uselibpqcompat", "true");
  return `${base}?${params}`;
}

/**
 * @param {Record<string, string | undefined>} env
 * @param {...string} names
 */
function firstUrl(env, ...names) {
  for (const name of names) {
    const value = env[name]?.trim();
    if (value) return withSupabaseSsl(value);
  }
  return undefined;
}

/** @param {Record<string, string | undefined>} [env] */
export function runtimeDatabaseUrl(env = process.env) {
  return firstUrl(env, "DATABASE_URL", "POSTGRES_URL");
}

/** @param {Record<string, string | undefined>} [env] */
export function migrationDatabaseUrl(env = process.env) {
  return firstUrl(env, "DATABASE_URL", "POSTGRES_URL_NON_POOLING", "POSTGRES_URL");
}
