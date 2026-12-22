import { mkdir, readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import { runtimeDatabaseUrl } from "../../scripts/database-url.mjs";
import { pendingMigrations } from "../../scripts/migration-plan.mjs";

type Sql = { query: (text: string, params?: unknown[]) => Promise<{ rows: unknown[] }> };

let client: Sql | null = null;
let ready: Promise<void> | null = null;

async function open(): Promise<Sql> {
  const databaseUrl = runtimeDatabaseUrl();
  if (databaseUrl) {
    const pool = new pg.Pool({ connectionString: databaseUrl, max: 3 });
    // An idle connection that drops emits "error", which would end the process.
    pool.on("error", (error) => console.error("[db] idle connection dropped", error));
    return {
      query: (text, params) => pool.query(text, params as never[]),
    };
  }
  const dir = join(process.cwd(), ".data", "pglite");
  await mkdir(dir, { recursive: true });
  const lite = new PGlite(dir);
  await lite.waitReady;
  return {
    query: async (text, params) => {
      if (!params?.length && /;\s*\S/.test(text)) {
        await lite.exec(text);
        return { rows: [] };
      }
      const result = await lite.query(text, params);
      return { rows: result.rows as unknown[] };
    },
  };
}

async function migrate(db: Sql) {
  await db.query(
    "create table if not exists _migrations (name text primary key, applied_at timestamptz not null default now())",
  );
  const applied = (await db.query("select name from _migrations")).rows as { name: string }[];
  const dir = join(process.cwd(), "migrations");
  let entries: string[] = [];
  try {
    entries = await readdir(dir);
  } catch {
    return;
  }
  for (const file of pendingMigrations(entries, applied.map((row) => row.name))) {
    const text = await readFile(join(dir, file.name), "utf8");
    await db.query(text);
    await db.query("insert into _migrations (name) values ($1)", [file.name]);
  }
}

export function ensureDbReady() {
  ready ??= (async () => {
    client = await open();
    await migrate(client);
    const { seedCatalog } = await import("./catalog/seed.server");
    await seedCatalog();
  })().catch((error) => {
    // Forget the failed start so the next request tries again.
    client = null;
    ready = null;
    throw error;
  });
  return ready;
}

export async function dbQuery<T>(text: string, params: unknown[] = []): Promise<T[]> {
  // During boot, seed calls this while `ready` is still pending. The client is
  // already open, so do not wait on `ready` again.
  if (!client) await ensureDbReady();
  const result = await client!.query(text, params);
  return result.rows as T[];
}

// Dev bootstraps from the Vite plugin. Production imports this module from a
// server function, which applies migrations and seeds an empty shelf.
if (process.env.NODE_ENV === "production") {
  ensureDbReady().catch((error) => console.error("[db] startup failed, will retry", error));
}
