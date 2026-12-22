import assert from "node:assert/strict";
import { test } from "node:test";
import pg from "pg";
import { migrationDatabaseUrl, runtimeDatabaseUrl } from "./database-url.mjs";

const pooled = "postgres://u:p@aws-0-us-west-1.pooler.supabase.com:6543/postgres?sslmode=require&supa=base-pooler.x";
const session = "postgres://u:p@aws-0-us-west-1.pooler.supabase.com:5432/postgres?sslmode=require";
const env = { POSTGRES_URL: pooled, POSTGRES_URL_NON_POOLING: session };

test("no database configured", () => {
  assert.equal(runtimeDatabaseUrl({}), undefined);
  assert.equal(migrationDatabaseUrl({ DATABASE_URL: " " }), undefined);
});

test("Supabase: site uses the pooled address, migrations the session one", () => {
  assert.match(runtimeDatabaseUrl(env), /:6543\//);
  assert.match(migrationDatabaseUrl(env), /:5432\//);
});

test("DATABASE_URL wins, and other hosts are untouched", () => {
  const other = "postgres://u:p@db.example.com/app?sslmode=require";
  assert.equal(runtimeDatabaseUrl({ ...env, DATABASE_URL: other }), other);
  assert.equal(migrationDatabaseUrl({ ...env, DATABASE_URL: other }), other);
});

test("pg always encrypts to Supabase, with or without sslmode in the address", () => {
  const bare = pooled.split("?")[0];
  for (const url of [pooled, bare, `${bare}?sslmode=disable`]) {
    const client = new pg.Client({ connectionString: runtimeDatabaseUrl({ POSTGRES_URL: url }) });
    assert.equal(client.connectionParameters.ssl.rejectUnauthorized, false);
  }
});

test("an explicit verify-full is kept", () => {
  const url = `${pooled.split("?")[0]}?sslmode=verify-full`;
  assert.equal(runtimeDatabaseUrl({ POSTGRES_URL: url }), url);
});
