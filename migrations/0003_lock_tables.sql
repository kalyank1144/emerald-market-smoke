-- Supabase can serve tables in the public schema over its own web API. This app
-- never uses that API: the server connects as the table owner, which row level
-- security does not restrict. With it on and no policies, the API reads nothing,
-- so the counter login and hidden products stay private.

alter table catalog_product enable row level security;
alter table catalog_image enable row level security;
alter table catalog_category enable row level security;
alter table catalog_category_image enable row level security;
alter table counter_account enable row level security;
alter table _migrations enable row level security;
