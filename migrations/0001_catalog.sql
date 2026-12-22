-- The live shelf. The public site reads catalog_product.
-- A later order table should reference catalog_product(id) and must not
-- require a schema change to this table. Hide a card with available = false
-- once orders exist, so the id stays put.

create table if not exists catalog_product (
  id text primary key,
  name text not null,
  category text not null check (category in ('vapes', 'cigarettes', 'hookah')),
  price text not null default 'Ask in store',
  blurb text not null default '',
  detail text not null default '',
  image text not null,
  featured boolean not null default false,
  confirm text,
  available boolean not null default true,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists catalog_image (
  product_id text primary key references catalog_product (id) on delete cascade,
  content_type text not null,
  data text not null
);

create table if not exists counter_account (
  id integer primary key default 1 check (id = 1),
  email text not null,
  password_hash text not null,
  updated_at timestamptz not null default now()
);
