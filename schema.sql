-- אתגר 365 · מבנה מסד הנתונים
-- להריץ פעם אחת ב-Supabase: SQL Editor > New query > להדביק הכל > Run

create extension if not exists pgcrypto;

-- קבוצות
create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null default 'אתגר 365',
  year int not null default 2027,
  created_at timestamptz not null default now()
);

-- חברים. user_id הוא המשתמש האנונימי של הטלפון.
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null,
  name text not null check (char_length(name) between 1 and 20),
  color text not null default '#C6F432',
  remind_time time,                      -- null = בלי תזכורת
  join_day int not null default 1,       -- מאיזה יום בשנה הוא בפנים
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  unique (group_id, name)
);
create index if not exists members_user_idx on public.members(user_id);

-- קוד השחזור נשמר מוצפן בטבלה נפרדת שאף אחד לא יכול לקרוא מהאפליקציה
create table if not exists public.member_secrets (
  member_id uuid primary key references public.members(id) on delete cascade,
  pin_hash text not null,
  failed_tries int not null default 0,
  locked_until timestamptz
);

-- סימונים: שורה לכל יום שבוצע
create table if not exists public.checkins (
  member_id uuid not null references public.members(id) on delete cascade,
  day int not null check (day between 1 and 366),
  count int not null check (count > 0),
  created_at timestamptz not null default now(),
  primary key (member_id, day)
);

-- קליפים (הקובץ עצמו ב-R2 או באחסון של Supabase, כאן רק הפרטים)
create table if not exists public.clips (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  day int not null,
  object_key text not null,
  caption text check (char_length(caption) <= 80),
  ready boolean not null default false,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours'
);
create index if not exists clips_group_idx on public.clips(group_id, created_at desc);

create table if not exists public.reactions (
  clip_id uuid not null references public.clips(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  kind text not null check (kind in ('fire','bolt')),
  primary key (clip_id, member_id, kind)
);

-- מנויי התראות של כל טלפון
create table if not exists public.push_subs (
  endpoint text primary key,
  member_id uuid not null references public.members(id) on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

-- עזרים
create or replace function public.my_member_ids() returns setof uuid
language sql stable security definer set search_path = public as $$
  select id from public.members where user_id = auth.uid()
$$;

create or replace function public.is_in_group(g uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where group_id = g and user_id = auth.uid())
$$;

create or replace function public.group_of(m uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select group_id from public.members where id = m
$$;

-- היום בשנה לפי שעון ישראל
create or replace function public.today_day() returns int
language sql stable as $$
  select extract(doy from (now() at time zone 'Asia/Jerusalem'))::int
$$;

-- דלי פרטי לסרטונים (משמש רק אם לא מחברים את Cloudflare R2)
insert into storage.buckets (id, name, public, file_size_limit) values ('clips', 'clips', false, 314572800)
on conflict (id) do nothing;

-- אבטחה: כל טבלה סגורה, ופותחים רק מה שצריך
alter table public.groups enable row level security;
alter table public.members enable row level security;
alter table public.member_secrets enable row level security;
alter table public.checkins enable row level security;
alter table public.clips enable row level security;
alter table public.reactions enable row level security;
alter table public.push_subs enable row level security;

drop policy if exists g_read on public.groups;
create policy g_read on public.groups for select using (public.is_in_group(id));

drop policy if exists m_read on public.members;
create policy m_read on public.members for select using (public.is_in_group(group_id));
drop policy if exists m_update on public.members;
create policy m_update on public.members for update using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke update on public.members from authenticated, anon;
grant update (name, color, remind_time) on public.members to authenticated;

drop policy if exists c_read on public.checkins;
create policy c_read on public.checkins for select using (public.is_in_group(public.group_of(member_id)));
drop policy if exists c_write on public.checkins;
create policy c_write on public.checkins for insert with check (member_id in (select public.my_member_ids()));
drop policy if exists c_delete on public.checkins;
create policy c_delete on public.checkins for delete using (member_id in (select public.my_member_ids()) and day = public.today_day());
-- אפשר לסמן רק את היום של היום (לא לסמן ימים שעברו)
create or replace function public.checkin_today_only() returns trigger language plpgsql as $$
begin
  if new.day <> public.today_day() then
    raise exception 'אפשר לסמן רק את היום';
  end if;
  return new;
end $$;
drop trigger if exists checkin_today_only on public.checkins;
create trigger checkin_today_only before insert on public.checkins for each row execute function public.checkin_today_only();

drop policy if exists cl_read on public.clips;
create policy cl_read on public.clips for select using (public.is_in_group(group_id) and expires_at > now());
drop policy if exists cl_update on public.clips;
create policy cl_update on public.clips for update using (member_id in (select public.my_member_ids()));
drop policy if exists cl_delete on public.clips;
create policy cl_delete on public.clips for delete using (member_id in (select public.my_member_ids()));
revoke update on public.clips from authenticated, anon;
grant update (ready, caption) on public.clips to authenticated;

drop policy if exists r_read on public.reactions;
create policy r_read on public.reactions for select using (public.is_in_group(public.group_of(member_id)));
drop policy if exists r_write on public.reactions;
create policy r_write on public.reactions for insert with check (member_id in (select public.my_member_ids()));
drop policy if exists r_delete on public.reactions;
create policy r_delete on public.reactions for delete using (member_id in (select public.my_member_ids()));

drop policy if exists p_write on public.push_subs;
create policy p_write on public.push_subs for insert with check (member_id in (select public.my_member_ids()));
drop policy if exists p_read on public.push_subs;
create policy p_read on public.push_subs for select using (member_id in (select public.my_member_ids()));
drop policy if exists p_delete on public.push_subs;
create policy p_delete on public.push_subs for delete using (member_id in (select public.my_member_ids()));
-- member_secrets: אין שום policy, כלומר סגורה לגמרי מהאפליקציה

-- פתיחת קבוצה חדשה
create or replace function public.create_group(p_group_name text, p_name text, p_color text, p_pin text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare g public.groups; m public.members; c text; alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  if auth.uid() is null then raise exception 'צריך להיות מחובר'; end if;
  if p_pin !~ '^[0-9]{4}$' then raise exception 'קוד שחזור צריך להיות 4 ספרות'; end if;
  loop
    c := '';
    for i in 1..6 loop c := c || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1); end loop;
    exit when not exists (select 1 from public.groups where code = c);
  end loop;
  insert into public.groups(code, name) values (c, coalesce(nullif(trim(p_group_name), ''), 'אתגר 365')) returning * into g;
  insert into public.members(group_id, user_id, name, color, join_day, is_admin)
    values (g.id, auth.uid(), trim(p_name), p_color, greatest(1, public.today_day()), true) returning * into m;
  insert into public.member_secrets(member_id, pin_hash) values (m.id, crypt(p_pin, gen_salt('bf')));
  return json_build_object('group_id', g.id, 'code', g.code, 'member_id', m.id);
end $$;

-- הצטרפות לקבוצה קיימת עם קוד
create or replace function public.join_group(p_code text, p_name text, p_color text, p_pin text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare g public.groups; m public.members;
begin
  if auth.uid() is null then raise exception 'צריך להיות מחובר'; end if;
  if p_pin !~ '^[0-9]{4}$' then raise exception 'קוד שחזור צריך להיות 4 ספרות'; end if;
  select * into g from public.groups where code = upper(trim(p_code));
  if g.id is null then raise exception 'לא מצאתי קבוצה עם הקוד הזה'; end if;
  if exists (select 1 from public.members where group_id = g.id and name = trim(p_name)) then
    raise exception 'השם הזה כבר תפוס בקבוצה. אם זה אתה, היכנס עם קוד השחזור';
  end if;
  if (select count(*) from public.members where group_id = g.id) >= 30 then raise exception 'הקבוצה מלאה'; end if;
  insert into public.members(group_id, user_id, name, color, join_day)
    values (g.id, auth.uid(), trim(p_name), p_color, greatest(1, public.today_day())) returning * into m;
  insert into public.member_secrets(member_id, pin_hash) values (m.id, crypt(p_pin, gen_salt('bf')));
  return json_build_object('group_id', g.id, 'code', g.code, 'member_id', m.id);
end $$;

-- חזרה לחשבון בטלפון חדש: קוד קבוצה + שם + קוד שחזור
create or replace function public.recover_member(p_code text, p_name text, p_pin text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare g public.groups; m public.members; s public.member_secrets;
begin
  if auth.uid() is null then raise exception 'צריך להיות מחובר'; end if;
  select * into g from public.groups where code = upper(trim(p_code));
  select * into m from public.members where group_id = g.id and name = trim(p_name);
  if m.id is null then raise exception 'לא מצאתי את השם הזה בקבוצה'; end if;
  select * into s from public.member_secrets where member_id = m.id;
  if s.member_id is null then raise exception 'אין קוד שחזור לשם הזה'; end if;
  if s.locked_until is not null and s.locked_until > now() then
    raise exception 'יותר מדי ניסיונות. נסה שוב בעוד שעה';
  end if;
  if s.pin_hash <> crypt(p_pin, s.pin_hash) then
    update public.member_secrets set failed_tries = failed_tries + 1,
      locked_until = case when failed_tries + 1 >= 5 then now() + interval '1 hour' else null end
      where member_id = m.id;
    return json_build_object('error', 'קוד שחזור לא נכון');
  end if;
  update public.member_secrets set failed_tries = 0, locked_until = null where member_id = m.id;
  delete from public.push_subs where member_id = m.id;
  update public.members set user_id = auth.uid() where id = m.id;
  return json_build_object('group_id', g.id, 'code', g.code, 'member_id', m.id);
end $$;

-- מנהל הקבוצה יכול להוציא חבר
create or replace function public.remove_member(p_member uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.members a join public.members b on a.group_id = b.group_id
                 where a.user_id = auth.uid() and a.is_admin and b.id = p_member and b.id <> a.id) then
    raise exception 'רק מנהל הקבוצה יכול להוציא חבר';
  end if;
  delete from public.members where id = p_member;
end $$;

grant execute on function public.create_group(text, text, text, text) to authenticated;
grant execute on function public.join_group(text, text, text, text) to authenticated;
grant execute on function public.recover_member(text, text, text) to authenticated;
grant execute on function public.remove_member(uuid) to authenticated;

-- תצוגה מקדימה של קבוצה לפני הצטרפות (שם הקבוצה ושמות החברים בלבד)
create or replace function public.group_preview(p_code text)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('name', g.name, 'year', g.year,
    'names', coalesce((select json_agg(m.name order by m.created_at) from public.members m where m.group_id = g.id), '[]'::json))
  from public.groups g where g.code = upper(trim(p_code))
$$;
grant execute on function public.group_preview(text) to anon, authenticated;
