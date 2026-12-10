-- CBAP Studio — schema cho đa người dùng + nhắc học qua email sau 22h.
-- Cách dùng: tạo project Supabase free -> SQL Editor -> dán toàn bộ file này -> Run.
-- (Hoặc: supabase db push nếu dùng CLI với thư mục migrations.)

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- profiles: 1 dòng / 1 tài khoản (auth.users)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  display_name text,
  timezone text not null default 'Asia/Ho_Chi_Minh',
  reminder_enabled boolean not null default true,
  reminder_email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- daily_activity: hoạt động học của từng người theo từng NGÀY (theo múi giờ
-- địa phương của người dùng, do client gửi lên qua RPC record_activity).
-- Đây là dữ liệu để job 22h biết "ai đã học hôm nay / ai chưa".
-- ---------------------------------------------------------------------------
create table if not exists public.daily_activity (
  user_id uuid not null references auth.users (id) on delete cascade,
  activity_date date not null,
  attempts integer not null default 0,
  minutes integer not null default 0,
  last_studied_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, activity_date)
);
create index if not exists daily_activity_date_idx on public.daily_activity (activity_date);

-- ---------------------------------------------------------------------------
-- reminder_logs: chống gửi trùng — khoá unique (user_id, local_date) bảo đảm
-- mỗi người tối đa 1 email nhắc / 1 ngày (theo ngày địa phương của họ),
-- kể cả khi cron chạy nhiều lần hoặc chạy trùng.
-- ---------------------------------------------------------------------------
create table if not exists public.reminder_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  local_date date not null,
  recipient text not null,
  status text not null default 'pending', -- pending | sent | failed
  provider_id text,
  error_detail text,
  sent_at timestamptz not null default now(),
  unique (user_id, local_date)
);

-- ---------------------------------------------------------------------------
-- RLS: mỗi người chỉ đọc/sửa hồ sơ & hoạt động của chính mình.
-- reminder_logs KHÔNG có policy cho client (chỉ service role của Edge Function đọc/ghi).
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.daily_activity enable row level security;
alter table public.reminder_logs enable row level security;

drop policy if exists "profiles: own select" on public.profiles;
create policy "profiles: own select" on public.profiles
  for select to authenticated using (id = auth.uid());

drop policy if exists "profiles: own update" on public.profiles;
create policy "profiles: own update" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "profiles: own insert" on public.profiles;
create policy "profiles: own insert" on public.profiles
  for insert to authenticated with check (id = auth.uid());

drop policy if exists "daily_activity: own select" on public.daily_activity;
create policy "daily_activity: own select" on public.daily_activity
  for select to authenticated using (user_id = auth.uid());

-- Tự tạo profile khi tài khoản auth được tạo (kèm timezone/display_name nếu client gửi metadata).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name, timezone, reminder_email)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(coalesce(new.email, ''), '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'timezone', 'Asia/Ho_Chi_Minh'),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- RPC record_activity: cộng dồn nguyên tử cho ngày hiện tại của người dùng.
-- Client chỉ gọi được cho chính auth.uid() của mình (security definer + guard).
-- ---------------------------------------------------------------------------
create or replace function public.record_activity(p_date date, p_attempts integer, p_minutes integer)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;
  insert into public.daily_activity (user_id, activity_date, attempts, minutes, last_studied_at)
  values (v_uid, p_date, greatest(coalesce(p_attempts, 0), 0), greatest(coalesce(p_minutes, 0), 0), now())
  on conflict (user_id, activity_date) do update set
    attempts = public.daily_activity.attempts + excluded.attempts,
    minutes = public.daily_activity.minutes + excluded.minutes,
    last_studied_at = now(),
    updated_at = now();
end;
$$;

grant execute on function public.record_activity(date, integer, integer) to authenticated;
