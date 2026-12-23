import { createServerFn } from "@tanstack/react-start";
import { products as seedProducts } from "@/data/products";
import { categories as seedCategories, type Category, type Product } from "@/data/store";

export type CounterProduct = Product & { available: boolean; sortOrder: number };

function publicShape(product: Product): Product {
  return {
    id: product.id,
    name: product.name,
    category: product.category,
    price: product.price,
    blurb: product.blurb,
    detail: product.detail,
    image: product.image,
    featured: product.featured,
    confirm: product.confirm,
  };
}

export const listPublicShelf = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const { listCategories, listShelf } = await import("./records.server");
    const [rows, categories] = await Promise.all([listShelf(false), listCategories()]);
    return { products: rows.map(publicShape), categories };
  } catch (error) {
    console.error("[catalog] public shelf fell back to the seed list", error);
    return { products: seedProducts.map(publicShape), categories: seedCategories };
  }
});

export const counterState = createServerFn({ method: "GET" }).handler(async () => {
  const { readCounterSession, counterEmail } = await import("./session.server");
  const { listCategories, listShelf } = await import("./records.server");
  if (!(await readCounterSession())) {
    return { signedIn: false as const, email: await counterEmail(), products: [], categories: [] as Category[] };
  }
  return {
    signedIn: true as const,
    email: await counterEmail(),
    products: await listShelf(true),
    categories: await listCategories(),
  };
});

export const counterSignIn = createServerFn({ method: "POST" })
  .validator((data: { email?: string; password?: string }) => data)
  .handler(async (ctx) => {
  const data = ctx.data;
  const { clearSignInAttempts, counterEmail, takeSignInAttempt, writeCounterSession } = await import("./session.server");
  const { dbQuery } = await import("@/lib/db");
  const { verifyPassword } = await import("./passwords");
  const email = (data.email ?? "").trim().toLowerCase();
  const password = data.password ?? "";
  await takeSignInAttempt();
  const account = await dbQuery<{ email: string; password_hash: string; session_version: number }>(
    "select email, password_hash, session_version from counter_account where id = 1",
  );
  const row = account[0];
  const ok =
    row &&
    email === row.email.toLowerCase() &&
    (await verifyPassword(password, row.password_hash));
  if (!ok) throw new Error("That email or password does not match.");
  await clearSignInAttempts();
  // Sign for the version the password was checked against, so a password change
  // that lands in between still signs this session out.
  writeCounterSession(row.session_version);
  return { email: await counterEmail() };
});

export const counterSignOut = createServerFn({ method: "POST" }).handler(async () => {
  const { clearCounterSession } = await import("./session.server");
  clearCounterSession();
  return { ok: true };
});

export const counterSave = createServerFn({ method: "POST" })
  .validator((data: {
    id?: string;
    name: string;
    category: string;
    price: string;
    blurb: string;
    detail: string;
    confirm: string;
    featured: boolean;
    available: boolean;
    image?: string;
    imageDataUrl?: string;
  }) => data)
  .handler(async (ctx) => {
  const { readCounterSession } = await import("./session.server");
  const { saveProduct } = await import("./records.server");
  if (!(await readCounterSession())) throw new Error("Sign in again.");
  const id = await saveProduct(ctx.data);
  return { id };
});

export const counterRemove = createServerFn({ method: "POST" })
  .validator((data: { id?: string }) => data)
  .handler(async (ctx) => {
  const { readCounterSession } = await import("./session.server");
  const { removeProduct } = await import("./records.server");
  if (!(await readCounterSession())) throw new Error("Sign in again.");
  const id = String(ctx.data.id ?? "");
  if (!id) throw new Error("Missing product.");
  await removeProduct(id);
  return { ok: true };
});

export const counterSaveCategory = createServerFn({ method: "POST" })
  .validator((data: { id?: string; name: string; blurb: string; imageDataUrl?: string }) => data)
  .handler(async (ctx) => {
    const { readCounterSession } = await import("./session.server");
    const { saveCategory } = await import("./records.server");
    if (!(await readCounterSession())) throw new Error("Sign in again.");
    const id = await saveCategory(ctx.data);
    return { id };
  });

export const counterRemoveCategory = createServerFn({ method: "POST" })
  .validator((data: { id?: string }) => data)
  .handler(async (ctx) => {
    const { readCounterSession } = await import("./session.server");
    const { removeCategory } = await import("./records.server");
    if (!(await readCounterSession())) throw new Error("Sign in again.");
    const id = String(ctx.data.id ?? "");
    if (!id) throw new Error("Missing department.");
    await removeCategory(id);
    return { ok: true };
  });

export const counterPassword = createServerFn({ method: "POST" })
  .validator((data: { current?: string; next?: string }) => data)
  .handler(async (ctx) => {
  const { readCounterSession, writeCounterSession } = await import("./session.server");
  const { dbQuery } = await import("@/lib/db");
  const { hashPassword, verifyPassword } = await import("./passwords");
  if (!(await readCounterSession())) throw new Error("Sign in again.");
  const data = ctx.data;
  const next = data.next ?? "";
  if (next.length < 8) throw new Error("Use at least 8 characters.");
  const rows = await dbQuery<{ password_hash: string }>(
    "select password_hash from counter_account where id = 1",
  );
  if (!rows[0] || !(await verifyPassword(data.current ?? "", rows[0].password_hash))) {
    throw new Error("The current password does not match.");
  }
  const updated = await dbQuery<{ session_version: number }>(
    `update counter_account set password_hash = $1, session_version = session_version + 1, updated_at = now()
     where id = 1 and password_hash = $2 returning session_version`,
    [await hashPassword(next), rows[0].password_hash],
  );
  if (!updated[0]) throw new Error("The password was just changed elsewhere. Sign in again.");
  // Other devices are signed out now. Keep this one signed in.
  writeCounterSession(updated[0].session_version);
  return { ok: true };
});
