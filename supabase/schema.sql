-- Show Tracker: the tables, in Supabase (Postgres).
--
-- Paste this whole file into Supabase → SQL Editor → New query → Run.
-- It is safe to run again: tables are only created if missing; functions and policies are replaced.
-- It never removes your data.
-- Every name starts with show_, so it can share a project with other apps.
--
-- Every table has a user_id, and Row Level Security (RLS) lets each signed-in person see and
-- change only their own rows. Visitors who are not signed in get nothing.

-- ---------- tables ----------

-- One row per entry in your tracker: a movie, or the seasons of a show you watched in one go.
-- The later seasons of the same show can be a second row.
create table if not exists public.show_titles (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users on delete cascade,
  notion_id      text,                   -- set on imported rows, so a second import skips them
  title          text not null check (btrim(title) <> ''),
  kind           text not null check (kind in ('movie', 'show')),
  status         text not null default 'watchlist' check (status in ('watchlist', 'watching', 'watched', 'stopped')),
  watched_part   text,                   -- which seasons or movies this entry is about, such as S1-4
  rating         numeric(3,1) check (rating between 0 and 10),
  language       text,
  service        text,                   -- where you watch it, such as Netflix
  genres         text[] not null default '{}',
  actors         text[] not null default '{}',
  release_year   int,
  runtime        int check (runtime > 0), -- minutes of the movie, or of one episode
  season_count   int check (season_count > 0),
  episode_count  int check (episode_count > 0),
  original_title text,
  description    text,
  notes          text not null default '',
  photos         text[] not null default '{}',
  poster_url     text,
  backdrop_url   text,                   -- a wide picture of a scene
  favorite       boolean not null default false, -- on the favorites list; the app shows it under the name chosen in Settings
  tmdb_id        int,                    -- the entry in The Movie Database the details came from
  tmdb_score     numeric(3,1),           -- the average score people gave it there
  imdb_id        text,                   -- the same title on IMDb, such as tt0111161
  imdb_score     numeric(3,1),           -- its score on IMDb, out of 10
  rotten_score   int,                    -- its score on Rotten Tomatoes, out of 100
  metacritic_score int,                  -- its score on Metacritic, out of 100
  scores_status  text not null default 'none' check (scores_status in ('none', 'done')), -- whether those three scores were asked for
  lookup_status  text not null default 'none' check (lookup_status in ('none', 'done', 'not_found')),
  created_at     timestamptz not null default now(),
  unique (user_id, notion_id)
);
alter table public.show_titles add column if not exists favorite boolean not null default false;
alter table public.show_titles add column if not exists imdb_id text;
alter table public.show_titles add column if not exists imdb_score numeric(3,1);
alter table public.show_titles add column if not exists rotten_score int;
alter table public.show_titles add column if not exists metacritic_score int;
alter table public.show_titles add column if not exists scores_status text not null default 'none' check (scores_status in ('none', 'done'));

-- One row each time you watch a title, so watching it again keeps the first dates.
create table if not exists public.show_watches (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  title_id    uuid not null references public.show_titles on delete cascade,
  started_on  date,                      -- null when only the last day is known
  finished_on date,                      -- null while you are still watching
  dropped     boolean not null default false, -- you stopped on finished_on without reaching the end
  check (started_on is not null or finished_on is not null),
  check (finished_on >= started_on),
  check (not dropped or finished_on is not null)
);
create index if not exists show_watches_title on public.show_watches (title_id);
-- A title can only be in the middle of one watch at a time.
create unique index if not exists show_watches_one_open on public.show_watches (title_id) where finished_on is null;

-- Your own lists, such as All Time Greats.
create table if not exists public.show_lists (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  notion_id  text,
  name       text not null check (btrim(name) <> ''),
  created_at timestamptz not null default now(),
  unique (user_id, notion_id)
);

-- Which titles are on which list.
create table if not exists public.show_list_titles (
  list_id  uuid not null references public.show_lists on delete cascade,
  title_id uuid not null references public.show_titles on delete cascade,
  user_id  uuid not null default auth.uid() references auth.users on delete cascade,
  primary key (list_id, title_id)
);
create index if not exists show_list_titles_title on public.show_list_titles (title_id);

-- Keys for iPhone Shortcuts. Only a hash is kept, so a key can't be read back from here.
create table if not exists public.show_api_keys (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users on delete cascade,
  name         text not null,
  key_hash     text not null unique,     -- SHA-256, as hex
  timezone     text not null,            -- decides which day "today" is, e.g. America/Los_Angeles
  created_at   timestamptz not null default now(),
  last_used_at timestamptz
);

-- ---------- security: everyone sees only their own rows ----------

do $$
declare t text;
begin
  foreach t in array array['show_titles', 'show_watches', 'show_lists', 'show_list_titles', 'show_api_keys'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "own rows" on public.%I', t);
    -- (select auth.uid()) instead of auth.uid(): Postgres runs it once per query, not once per row
    execute format('create policy "own rows" on public.%I for all to authenticated
                      using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated, service_role', t);
  end loop;
end $$;

-- ---------- actions that change several rows together ----------

-- Moves a title to another status and keeps its dates in step.
--   watching   opens a new watch on p_day, unless one is already open
--   watched    closes the open watch on p_day, or records a watch with only that day
--   watchlist  removes the open watch: the title was not really started
--   stopped    closes the open watch on p_day and marks it as not finished
create or replace function public.show_set_status(p_title uuid, p_status text, p_day date)
returns void
language plpgsql
security invoker -- runs as the caller, so the policies above still apply
set search_path = ''
as $$
declare
  v_user uuid;
  v_status text;
begin
  select user_id, status into v_user, v_status from public.show_titles where id = p_title for update;
  if v_user is null then
    raise exception 'This title is not in your tracker.';
  end if;
  if v_status = p_status then
    return;
  end if;

  if p_status = 'watching' then
    insert into public.show_watches (user_id, title_id, started_on) values (v_user, p_title, p_day)
      on conflict (title_id) where finished_on is null do nothing;
  elsif p_status = 'watched' then
    update public.show_watches set finished_on = p_day where title_id = p_title and finished_on is null;
    if not found then
      insert into public.show_watches (user_id, title_id, finished_on) values (v_user, p_title, p_day);
    end if;
  elsif p_status = 'watchlist' then
    delete from public.show_watches where title_id = p_title and finished_on is null;
  elsif p_status = 'stopped' then
    update public.show_watches set finished_on = p_day, dropped = true where title_id = p_title and finished_on is null;
  end if;

  update public.show_titles set status = p_status where id = p_title;
end $$;

-- Adds a title, or moves it when it is already in the tracker. So "I'm watching X" works whether or not
-- X was on the watchlist. A title you have watched is never moved back to the watchlist.
-- The same title with another watched_part (other seasons) is a separate entry.
-- Returns { id, title, result } where result is 'added', 'moved' or 'unchanged'.
create or replace function public.show_add(
  p_user uuid, p_title text, p_kind text, p_status text, p_day date,
  p_part text default null, p_language text default null, p_service text default null, p_rating numeric default null
) returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_title text := btrim(p_title);
  v_row public.show_titles;
  v_result text := 'unchanged';
begin
  -- Two taps on the same Shortcut wait for each other, so they can't both add the title.
  perform pg_advisory_xact_lock(hashtextextended(p_user::text || lower(normalize(v_title)), 0));

  select * into v_row from public.show_titles t
    where t.user_id = p_user
      and lower(normalize(btrim(t.title))) = lower(normalize(v_title))
      and t.kind = p_kind
      and lower(coalesce(t.watched_part, '')) = lower(coalesce(p_part, ''))
    order by case t.status when 'watching' then 0 when 'watchlist' then 1 when 'stopped' then 2 else 3 end, t.created_at
    limit 1;

  if v_row.id is null then
    insert into public.show_titles (user_id, title, kind, watched_part, language, service)
      values (p_user, v_title, p_kind, p_part, p_language, p_service)
      returning * into v_row;
    v_result := 'added';
  end if;

  if v_row.status <> p_status and not (p_status = 'watchlist' and v_result <> 'added') then
    perform public.show_set_status(v_row.id, p_status, p_day);
    if v_result <> 'added' then
      v_result := 'moved';
    end if;
  end if;

  update public.show_titles set
    rating = coalesce(p_rating, rating),
    language = coalesce(language, p_language),
    service = coalesce(service, p_service)
    where id = v_row.id;

  return jsonb_build_object('id', v_row.id, 'title', v_row.title, 'result', v_result);
end $$;

-- Saves the dates of one watch (p_watch is null for a new one) and keeps the title's status in step:
-- a watch without a last day means you are watching it; otherwise the newest watch decides between
-- watched and stopped.
create or replace function public.show_save_watch(p_watch uuid, p_title uuid, p_started date, p_finished date, p_dropped boolean)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user uuid;
  v_dropped boolean;
begin
  select user_id into v_user from public.show_titles where id = p_title for update;
  if v_user is null then
    raise exception 'This title is not in your tracker.';
  end if;
  if p_watch is null then
    insert into public.show_watches (user_id, title_id, started_on, finished_on, dropped) values (v_user, p_title, p_started, p_finished, p_dropped);
  else
    update public.show_watches set started_on = p_started, finished_on = p_finished, dropped = p_dropped where id = p_watch and title_id = p_title;
  end if;
  if exists (select 1 from public.show_watches where title_id = p_title and finished_on is null) then
    update public.show_titles set status = 'watching' where id = p_title;
  else
    select dropped into v_dropped from public.show_watches where title_id = p_title order by finished_on desc, id limit 1;
    update public.show_titles set status = case when v_dropped then 'stopped' else 'watched' end where id = p_title;
  end if;
end $$;

-- Makes p_titles the titles of one list: the others are taken off it.
create or replace function public.show_set_list(p_list uuid, p_titles uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not exists (select 1 from public.show_lists where id = p_list) then
    raise exception 'This list is not in your tracker.';
  end if;
  delete from public.show_list_titles where list_id = p_list and title_id <> all(p_titles);
  insert into public.show_list_titles (list_id, title_id)
    select p_list, t.id from public.show_titles t where t.id = any(p_titles)
    on conflict do nothing;
end $$;

-- Puts the titles in p_with on the favorites list and takes the ones in p_without off it.
create or replace function public.show_set_favorites(p_with uuid[], p_without uuid[])
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.show_titles set favorite = (id = any(p_with)) where id = any(p_with || p_without);
$$;

-- Makes p_lists the lists one title is on: it is taken off the others.
create or replace function public.show_set_title_lists(p_title uuid, p_lists uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not exists (select 1 from public.show_titles where id = p_title) then
    raise exception 'This title is not in your tracker.';
  end if;
  delete from public.show_list_titles where title_id = p_title and list_id <> all(p_lists);
  insert into public.show_list_titles (list_id, title_id)
    select l.id, p_title from public.show_lists l where l.id = any(p_lists)
    on conflict do nothing;
end $$;

-- Saves a whole import, or nothing at all when any row is wrong.
create or replace function public.show_import(p_data jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  insert into public.show_lists (id, notion_id, name)
    select id, notion_id, name
    from jsonb_populate_recordset(null::public.show_lists, p_data -> 'lists');

  insert into public.show_titles (id, notion_id, title, kind, status, watched_part, rating, language, service, genres, release_year, notes, photos)
    select id, notion_id, title, kind, status, watched_part, rating, language, service, genres, release_year, notes, photos
    from jsonb_populate_recordset(null::public.show_titles, p_data -> 'titles');

  insert into public.show_watches (title_id, started_on, finished_on, dropped)
    select title_id, started_on, finished_on, dropped
    from jsonb_populate_recordset(null::public.show_watches, p_data -> 'watches');

  insert into public.show_list_titles (list_id, title_id)
    select list_id, title_id
    from jsonb_populate_recordset(null::public.show_list_titles, p_data -> 'list_titles');
end $$;

revoke execute on function public.show_set_status(uuid, text, date) from public, anon;
revoke execute on function public.show_add(uuid, text, text, text, date, text, text, text, numeric) from public, anon;
revoke execute on function public.show_save_watch(uuid, uuid, date, date, boolean) from public, anon;
revoke execute on function public.show_set_list(uuid, uuid[]) from public, anon;
revoke execute on function public.show_set_title_lists(uuid, uuid[]) from public, anon;
revoke execute on function public.show_set_favorites(uuid[], uuid[]) from public, anon;
revoke execute on function public.show_import(jsonb) from public, anon;
grant execute on function public.show_set_status(uuid, text, date) to authenticated, service_role;
grant execute on function public.show_add(uuid, text, text, text, date, text, text, text, numeric) to authenticated, service_role;
grant execute on function public.show_save_watch(uuid, uuid, date, date, boolean) to authenticated;
grant execute on function public.show_set_list(uuid, uuid[]) to authenticated;
grant execute on function public.show_set_title_lists(uuid, uuid[]) to authenticated;
grant execute on function public.show_set_favorites(uuid[], uuid[]) to authenticated;
grant execute on function public.show_import(jsonb) to authenticated;

-- ---------- pictures ----------

-- Posters and photos you upload. Anyone who has a picture's exact link can open it; only you can add or remove yours.
-- Each person's files are in a folder named after their user id.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('show-images', 'show-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
  on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "show images: own folder" on storage.objects;
create policy "show images: own folder" on storage.objects for all to authenticated
  using (bucket_id = 'show-images' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'show-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
