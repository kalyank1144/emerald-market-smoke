import type { CategoryId, Product } from "@/data/store";
import { dbQuery } from "@/lib/db";

export type ShelfProduct = Product & { available: boolean; sortOrder: number };

type Row = {
  id: string;
  name: string;
  category: CategoryId;
  price: string;
  blurb: string;
  detail: string;
  image: string;
  featured: boolean;
  confirm: string | null;
  available: boolean;
  sort_order: number;
};

function toProduct(row: Row): ShelfProduct {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    price: row.price,
    blurb: row.blurb,
    detail: row.detail,
    image: row.image,
    featured: row.featured,
    confirm: row.confirm ?? undefined,
    available: row.available,
    sortOrder: row.sort_order,
  };
}

const columns = `id, name, category, price, blurb, detail, image, featured, confirm, available, sort_order`;

export async function listShelf(includeHidden: boolean) {
  const rows = await dbQuery<Row>(
    `select ${columns} from catalog_product
     ${includeHidden ? "" : "where available = true"}
     order by sort_order, name`,
  );
  return rows.map(toProduct);
}

export async function imageFor(id: string) {
  const rows = await dbQuery<{ content_type: string; data: string; available: boolean }>(
    `select i.content_type, i.data, p.available from catalog_image i
     join catalog_product p on p.id = i.product_id where i.product_id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

export function slugify(name: string) {
  const base = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
  return base || "item";
}

export async function uniqueId(name: string) {
  const base = slugify(name);
  const rows = await dbQuery<{ id: string }>("select id from catalog_product where id = $1 or id like $2", [
    base,
    `${base}-%`,
  ]);
  const taken = new Set(rows.map((row) => row.id));
  if (!taken.has(base)) return base;
  for (let n = 2; n < 100; n += 1) {
    const next = `${base}-${n}`;
    if (!taken.has(next)) return next;
  }
  return `${base}-${Date.now()}`;
}

export type ProductInput = {
  id?: string;
  name: string;
  category: string;
  price: string;
  blurb: string;
  detail: string;
  confirm: string;
  featured: boolean;
  available: boolean;
  imageDataUrl?: string;
};

export function parseProductInput(input: ProductInput) {
  const name = input.name.trim();
  const category = input.category.trim();
  const price = input.price.trim() || "Ask in store";
  const blurb = input.blurb.trim();
  const detail = input.detail.trim();
  const confirm = input.confirm.trim();
  if (name.length < 2 || name.length > 80) throw new Error("Give the product a name.");
  if (!category) throw new Error("Pick a department.");
  if (price.length > 40) throw new Error("Keep the price short. Use Ask in store if it moves.");
  if (blurb.length > 160) throw new Error("The short line is too long.");
  if (detail.length > 600) throw new Error("The note is too long.");
  if (confirm.length > 80) throw new Error("The confirm line is too long.");
  const image = readPhoto(input.imageDataUrl);
  return {
    name,
    category,
    price,
    blurb,
    detail,
    confirm: confirm || null,
    featured: Boolean(input.featured),
    available: Boolean(input.available),
    image,
  };
}

export async function assertFeaturedRoom(id: string | null, featured: boolean) {
  if (!featured) return;
  const rows = await dbQuery<{ count: string }>(
    "select count(*)::text as count from catalog_product where featured = true and id <> $1",
    [id ?? ""],
  );
  if (Number(rows[0]?.count ?? 0) >= 4) {
    throw new Error("The front shelf holds four. Take one off featured first.");
  }
}

export async function listCategories() {
  const rows = await dbQuery<{ id: string; name: string; blurb: string; image: string }>(
    "select id, name, blurb, image from catalog_category order by sort_order, name",
  );
  return rows;
}

export async function categoryImageFor(id: string) {
  const rows = await dbQuery<{ content_type: string; data: string }>(
    "select content_type, data from catalog_category_image where category_id = $1",
    [id],
  );
  return rows[0] ?? null;
}

export type CategoryInput = {
  id?: string;
  name: string;
  blurb: string;
  imageDataUrl?: string;
};

export async function saveCategory(input: CategoryInput) {
  const name = input.name.trim();
  const blurb = input.blurb.trim();
  if (name.length < 2 || name.length > 40) throw new Error("Give the department a name.");
  if (blurb.length > 140) throw new Error("The short line is too long.");
  const image = readPhoto(input.imageDataUrl);
  const id = input.id?.trim() || (await uniqueCategoryId(name));
  const current = await dbQuery<{ id: string; image: string }>(
    "select id, image from catalog_category where id = $1",
    [id],
  );
  if (input.id && current.length === 0) throw new Error("That department is no longer on the shelf.");
  const imagePath = image ? `/api/category-image/${id}?v=${Date.now()}` : (current[0]?.image ?? "");
  if (current[0]) {
    await dbQuery(
      "update catalog_category set name = $2, blurb = $3, image = $4, updated_at = now() where id = $1",
      [id, name, blurb, imagePath],
    );
  } else {
    const next = await dbQuery<{ max: number | null }>("select max(sort_order) as max from catalog_category");
    await dbQuery(
      "insert into catalog_category (id, name, blurb, image, sort_order) values ($1,$2,$3,$4,$5)",
      [id, name, blurb, imagePath, Number(next[0]?.max ?? 0) + 1],
    );
  }
  if (image) {
    await dbQuery(
      `insert into catalog_category_image (category_id, content_type, data) values ($1,$2,$3)
       on conflict (category_id) do update set content_type = excluded.content_type, data = excluded.data`,
      [id, image.contentType, image.data],
    );
  }
  return id;
}

export async function removeCategory(id: string) {
  const rows = await dbQuery<{ count: string }>(
    "select count(*)::text as count from catalog_product where category = $1",
    [id],
  );
  if (Number(rows[0]?.count ?? 0) > 0) {
    throw new Error("This department still has products. Move them or remove them first.");
  }
  await dbQuery("delete from catalog_category where id = $1", [id]);
}

async function uniqueCategoryId(name: string) {
  const base = slugify(name);
  const rows = await dbQuery<{ id: string }>(
    "select id from catalog_category where id = $1 or id like $2",
    [base, `${base}-%`],
  );
  const taken = new Set(rows.map((row) => row.id));
  if (!taken.has(base)) return base;
  for (let n = 2; n < 100; n += 1) {
    const next = `${base}-${n}`;
    if (!taken.has(next)) return next;
  }
  return `${base}-${Date.now()}`;
}

function readPhoto(dataUrl: string | undefined) {
  if (!dataUrl) return null;
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([a-z0-9+/=\s]+)$/i.exec(dataUrl);
  if (!match) throw new Error("Use a JPEG, PNG, or WebP photo.");
  const data = match[2].replace(/\s/g, "");
  if (data.length > 1_800_000) throw new Error("That photo is too large. Use one under about 1 MB.");
  return { contentType: match[1].toLowerCase(), data };
}

export async function saveProduct(input: ProductInput) {
  const parsed = parseProductInput(input);
  const known = await dbQuery<{ id: string }>("select id from catalog_category where id = $1", [
    parsed.category,
  ]);
  if (!known[0]) throw new Error("Pick a department.");
  const id = input.id?.trim() || (await uniqueId(parsed.name));
  const current = await dbQuery<{ id: string; image: string }>(
    "select id, image from catalog_product where id = $1",
    [id],
  );
  if (input.id && current.length === 0) throw new Error("That product is no longer on the shelf.");
  if (!input.id && current.length > 0) throw new Error("That name is already in use. Change it slightly.");
  if (!current[0] && !parsed.image) throw new Error("Add a photo.");
  if (parsed.featured && !parsed.available) {
    throw new Error("A hidden product cannot sit on the front shelf.");
  }
  await assertFeaturedRoom(current[0]?.id ?? null, parsed.featured);
  const imagePath = parsed.image
    ? `/api/shelf-image/${id}?v=${Date.now()}`
    : (current[0]?.image ?? "");
  if (current[0]) {
    await dbQuery(
      `update catalog_product set
         name = $2, category = $3, price = $4, blurb = $5, detail = $6, image = $7,
         featured = $8, confirm = $9, available = $10, updated_at = now()
       where id = $1`,
      [
        id,
        parsed.name,
        parsed.category,
        parsed.price,
        parsed.blurb,
        parsed.detail,
        imagePath,
        parsed.featured,
        parsed.confirm,
        parsed.available,
      ],
    );
  } else {
    const next = await dbQuery<{ max: number | null }>("select max(sort_order) as max from catalog_product");
    await dbQuery(
      `insert into catalog_product
        (id, name, category, price, blurb, detail, image, featured, confirm, available, sort_order)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [
        id,
        parsed.name,
        parsed.category,
        parsed.price,
        parsed.blurb,
        parsed.detail,
        imagePath,
        parsed.featured,
        parsed.confirm,
        parsed.available,
        Number(next[0]?.max ?? 0) + 1,
      ],
    );
  }
  if (parsed.image) {
    await dbQuery(
      `insert into catalog_image (product_id, content_type, data) values ($1,$2,$3)
       on conflict (product_id) do update set content_type = excluded.content_type, data = excluded.data`,
      [id, parsed.image.contentType, parsed.image.data],
    );
  }
  return id;
}

export async function removeProduct(id: string) {
  await dbQuery("delete from catalog_product where id = $1", [id]);
}
