-- Changing the password bumps session_version, which signs out every other device.
alter table counter_account add column if not exists session_version integer not null default 1;

-- Recent sign-in attempts per visitor. The visitor key is a keyed hash, not an address.
create table if not exists counter_attempt (
  visitor text primary key,
  attempts integer not null default 0,
  window_start timestamptz not null default now()
);

alter table counter_attempt enable row level security;
