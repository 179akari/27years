-- 可选示例数据：仅用于预览布局，正式使用前可在后台删除，或运行文件末尾的清理语句。
-- 建议先运行 schema.sql，再运行本文件。

insert into public.entries
  (id, type, subtype, title, creator, status, rating, started_at, finished_at, tags, note, source_url, bvid, parent_id, year)
values
  ('11111111-1111-4111-8111-111111111111', 'reading', null, '示例：长长的路', '示例作者', 'done', 4.5,
   '2027-01-03', '2027-01-18', array['小说','年度精选'], '这是一条示例记录，用来预览排版。', null, null, null, 2027),
  ('22222222-2222-4222-8222-222222222222', 'watching', null, '示例：一部电影', '示例导演', 'done', 5.0,
   '2027-02-11', '2027-02-11', array['电影'], '短评示例。', null, null, null, 2027),
  ('33333333-3333-4333-8333-333333333333', 'other', 'video', '示例：某游戏主线流程', '示例UP主', 'doing', null,
   '2027-03-01', null, array['游戏','录屏'], '父条目：代表一整个系列。', 'https://www.bilibili.com/video/BV1xx411c7mD', 'BV1xx411c7mD', null, 2027),
  ('44444444-4444-4444-8444-444444444444', 'other', 'video', '第 01 期 · 开场', '示例UP主', 'done', 4.0,
   '2027-03-02', '2027-03-02', array['游戏'], '子条目：一条录屏。', 'https://www.bilibili.com/video/BV1xx411c7mD?p=1', 'BV1xx411c7mD',
   '33333333-3333-4333-8333-333333333333', 2027),
  ('55555555-5555-4555-8555-555555555555', 'other', 'video', '第 02 期 · 继续', '示例UP主', 'done', 4.5,
   '2027-03-03', '2027-03-03', array['游戏'], '子条目：又一条录屏。', 'https://www.bilibili.com/video/BV1xx411c7mD?p=2', 'BV1xx411c7mD',
   '33333333-3333-4333-8333-333333333333', 2027)
on conflict (id) do nothing;

insert into public.characters (id, name, cognition)
values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '示例角色', '在书影或游戏里认识的角色，认知写在这里。')
on conflict (id) do nothing;

insert into public.character_sources (character_id, entry_id)
values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '33333333-3333-4333-8333-333333333333')
on conflict do nothing;

-- 清理示例数据（需要时取消注释运行）：
-- delete from public.character_sources;
-- delete from public.characters;
-- delete from public.entries;
