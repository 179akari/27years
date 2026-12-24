-- 27年 · 个人阅读/观影/其他记录站
-- Supabase 建表脚本（幂等，可重复运行）
-- 在 Supabase 控制台 → SQL Editor → New query 粘贴后点 Run

-- 0. 必要扩展
create extension if not exists "pgcrypto";

-- 1. 条目表（支持无限层级：parent_id 自引用）
create table if not exists public.entries (
  id          uuid primary key default gen_random_uuid(),
  type        text not null check (type in ('reading', 'watching', 'other')),
  subtype     text check (subtype in ('video', 'post', 'article', null)),
  title       text not null,
  creator     text,
  status      text not null default 'done' check (status in ('want', 'doing', 'done', 'dropped')),
  rating      numeric(2, 1) check (rating >= 0.5 and rating <= 5.0),
  started_at  date,
  finished_at date,
  tags        text[] not null default '{}',
  note        text,
  cover_url   text,
  source_url  text,
  bvid        text,
  parent_id   uuid references public.entries(id) on delete set null,
  year        integer not null default 2027,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists entries_parent_idx on public.entries(parent_id);
create index if not exists entries_type_idx on public.entries(type);
create index if not exists entries_year_idx on public.entries(year);
create index if not exists entries_finished_idx on public.entries(finished_at desc);

-- 2. 人物志
create table if not exists public.characters (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  cognition  text,
  image_url  text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. 人物 ↔ 出处条目（多对多）
create table if not exists public.character_sources (
  character_id uuid not null references public.characters(id) on delete cascade,
  entry_id     uuid not null references public.entries(id) on delete cascade,
  primary key (character_id, entry_id)
);

create index if not exists character_sources_entry_idx on public.character_sources(entry_id);

-- 3.5 人物 ↔ 人物关系（单向记录关系标签，详情正反双向展示）
create table if not exists public.character_relations (
  character_id uuid not null references public.characters(id) on delete cascade,
  related_id   uuid not null references public.characters(id) on delete cascade,
  relations    text[] not null default '{}',
  note         text not null default '',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  primary key (character_id, related_id),
  check (character_id <> related_id)
);

alter table public.character_relations add column if not exists note text not null default '';
create index if not exists character_relations_related_idx on public.character_relations(related_id);

-- 4. 行级安全：所有人可读，仅登录用户可写
alter table public.entries            enable row level security;
alter table public.characters         enable row level security;
alter table public.character_sources  enable row level security;
alter table public.character_relations enable row level security;

drop policy if exists "entries_public_read"   on public.entries;
drop policy if exists "entries_auth_write"    on public.entries;
drop policy if exists "characters_public_read" on public.characters;
drop policy if exists "characters_auth_write"  on public.characters;
drop policy if exists "sources_public_read"   on public.character_sources;
drop policy if exists "sources_auth_write"    on public.character_sources;
drop policy if exists "relations_public_read" on public.character_relations;
drop policy if exists "relations_auth_write"  on public.character_relations;

create policy "entries_public_read" on public.entries for select to anon, authenticated using (true);
create policy "entries_auth_write" on public.entries for all to authenticated using (true) with check (true);
create policy "characters_public_read" on public.characters for select to anon, authenticated using (true);
create policy "characters_auth_write" on public.characters for all to authenticated using (true) with check (true);
create policy "sources_public_read" on public.character_sources for select to anon, authenticated using (true);
create policy "sources_auth_write" on public.character_sources for all to authenticated using (true) with check (true);
create policy "relations_public_read" on public.character_relations for select to anon, authenticated using (true);
create policy "relations_auth_write" on public.character_relations for all to authenticated using (true) with check (true);

-- 表级授权（关闭"自动授予新表 API 访问权限"时必须显式执行）
grant usage on schema public to anon, authenticated;
grant select on public.entries, public.characters, public.character_sources, public.character_relations to anon;
grant all on public.entries, public.characters, public.character_sources, public.character_relations to authenticated;

-- 5. 存储桶：条目封面 + 人物图片（公开读，登录用户写）
insert into storage.buckets (id, name, public)
values ('covers', 'covers', true), ('characters', 'characters', true)
on conflict (id) do update set public = true;

drop policy if exists "covers_public_read" on storage.objects;
drop policy if exists "covers_auth_write" on storage.objects;
drop policy if exists "characters_public_read" on storage.objects;
drop policy if exists "characters_auth_write" on storage.objects;

create policy "covers_public_read" on storage.objects for select to anon, authenticated using (bucket_id = 'covers');
create policy "covers_auth_write" on storage.objects for all to authenticated using (bucket_id = 'covers') with check (bucket_id = 'covers');
create policy "characters_public_read" on storage.objects for select to anon, authenticated using (bucket_id = 'characters');
create policy "characters_auth_write" on storage.objects for all to authenticated using (bucket_id = 'characters') with check (bucket_id = 'characters');

-- 6. 完成提示
select 'schema ready: entries / characters / character_sources / character_relations + buckets covers, characters' as result;
