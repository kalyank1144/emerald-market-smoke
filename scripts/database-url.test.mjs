import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import pg from "pg";
import { migrationDatabase, runtimeDatabase } from "./database-url.mjs";
import { SUPABASE_CA } from "./supabase-ca.mjs";

const pooled = "postgres://u:p@aws-0-us-west-2.pooler.supabase.com:6543/postgres?sslmode=require&supa=base-pooler.x";
const session = "postgres://u:p@aws-0-us-west-2.pooler.supabase.com:5432/postgres?sslmode=require";
const env = { POSTGRES_URL: pooled, POSTGRES_URL_NON_POOLING: session };

test("no database configured", () => {
  assert.equal(runtimeDatabase({}), undefined);
  assert.equal(migrationDatabase({ DATABASE_URL: " " }), undefined);
});

test("Supabase: site uses the pooled address, migrations the session one", () => {
  assert.match(runtimeDatabase(env).connectionString, /:6543\//);
  assert.match(migrationDatabase(env).connectionString, /:5432\//);
});

test("DATABASE_URL wins, and other hosts are untouched", () => {
  const other = "postgres://u:p@db.example.com/app?sslmode=require";
  assert.deepEqual(runtimeDatabase({ ...env, DATABASE_URL: other }), { connectionString: other });
  assert.deepEqual(migrationDatabase({ ...env, DATABASE_URL: other }), { connectionString: other });
});

test("Supabase is always encrypted and checked, whatever the address says", () => {
  const bare = pooled.split("?")[0];
  for (const url of [pooled, bare, `${bare}?sslmode=disable`, `${bare}?sslmode=no-verify`]) {
    const client = new pg.Client(runtimeDatabase({ POSTGRES_URL: url }));
    assert.equal(client.connectionParameters.ssl.rejectUnauthorized, true);
    assert.equal(client.connectionParameters.ssl.ca, SUPABASE_CA);
  }
});

test("the built-in certificate matches the file from Supabase", () => {
  assert.equal(SUPABASE_CA.trim(), readFileSync("certs/supabase-ca.crt", "utf8").trim());
});
