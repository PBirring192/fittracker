create extension if not exists pgcrypto;

create table if not exists entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  meal text,
  food text,
  calories int,
  protein int,
  carbs int,
  fat int,
  fiber int
);

create table if not exists weights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  weight numeric
);
create unique index if not exists weights_user_date_idx on weights(user_id, date);

create table if not exists settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  calories_target int default 2000,
  protein_target int default 150,
  carbs_target int default 250,
  fat_target int default 70,
  fiber_target int default 30
);

alter table entries enable row level security;
alter table weights enable row level security;
alter table settings enable row level security;

create policy "entries_select" on entries for select using (auth.uid() = user_id);
create policy "entries_modify" on entries for all using (auth.uid() = user_id);
create policy "weights_select" on weights for select using (auth.uid() = user_id);
create policy "weights_modify" on weights for all using (auth.uid() = user_id);
create policy "settings_all" on settings for all using (auth.uid() = user_id);
