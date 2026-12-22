import { products } from "@/data/products";
import { dbQuery } from "@/lib/db";
import { runtimeDatabaseUrl } from "../../../scripts/database-url.mjs";
import { hashPassword } from "@/lib/catalog/passwords";

export const COUNTER_EMAIL = "counter@emeraldmarket.local";

/** Starting password until the counter changes it. Override with OWNER_PASSWORD. */
export function startingPassword() {
  return process.env.OWNER_PASSWORD?.trim() || "emerald-counter";
}

export async function seedCatalog() {
  const existing = await dbQuery<{ count: string }>("select count(*)::text as count from catalog_product");
  if (existing[0]?.count === "0") {
    for (const [index, product] of products.entries()) {
      await dbQuery(
        `insert into catalog_product
          (id, name, category, price, blurb, detail, image, featured, confirm, available, sort_order)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,true,$10)
         on conflict (id) do nothing`,
        [
          product.id,
          product.name,
          product.category,
          product.price,
          product.blurb,
          product.detail,
          product.image,
          Boolean(product.featured),
          product.confirm ?? null,
          index,
        ],
      );
    }
  }

  const account = await dbQuery<{ id: number }>("select id from counter_account where id = 1");
  if (account.length === 0) {
    // The fallback password is in the public source. Leave the login uncreated.
    const shared = process.env.NODE_ENV === "production" || Boolean(runtimeDatabaseUrl());
    if (shared && !process.env.OWNER_PASSWORD?.trim()) {
      console.error("[catalog] OWNER_PASSWORD is not set, so no counter login was created.");
      return;
    }
    await dbQuery(
      "insert into counter_account (id, email, password_hash) values (1, $1, $2) on conflict (id) do nothing",
      [COUNTER_EMAIL, await hashPassword(startingPassword())],
    );
  }
}
