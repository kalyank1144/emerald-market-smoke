-- Departments the counter can add. A category id stays put, the same way a
-- product id does, so a later order can name the department without a rewrite.
-- Drop the old three-value check before inserting anything new.

create table if not exists catalog_category (
  id text primary key,
  name text not null,
  blurb text not null default '',
  image text not null default '',
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists catalog_category_image (
  category_id text primary key references catalog_category (id) on delete cascade,
  content_type text not null,
  data text not null
);

alter table catalog_product drop constraint if exists catalog_product_category_check;

insert into catalog_category (id, name, blurb, image, sort_order) values
  ('vapes', 'Vapes', 'Disposables, kits, and the pods that fit them.', '/images/products/geek-bar-pulse-x.jpg', 0),
  ('cigarettes', 'Cigarettes', 'The boxes on the shelf, by name and size.', '/images/products/marlboro-gold.jpg', 1),
  ('hookah', 'Hookah', 'A hookah, and the shisha tins next to it.', '/images/products/hookah.jpg', 2)
on conflict (id) do nothing;
