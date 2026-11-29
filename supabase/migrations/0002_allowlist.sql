create table if not exists public.allowed_emails (
  email text primary key check (email = lower(email) and length(email) > 3)
);

alter table public.allowed_emails enable row level security;

-- Tidak ada policy untuk anon/authenticated. Daftar izin hanya dikelola Dashboard.
revoke all on table public.allowed_emails from anon, authenticated;

create or replace function public.check_signup_allowed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email is null or not exists (
    select 1 from public.allowed_emails
    where email = lower(new.email)
  ) then
    raise exception 'Email belum diizinkan mendaftar';
  end if;
  return new;
end;
$$;

-- Trigger ini adalah opsi yang diminta; gunakan BEFORE agar penolakan terjadi
-- sebelum row auth.users dibuat. Auth Hook menjadi jalur utama bila project
-- Supabase tidak mengizinkan trigger pada auth.users.
drop trigger if exists before_signup_allowlist on auth.users;
create trigger before_signup_allowlist
before insert on auth.users
for each row execute function public.check_signup_allowed();

-- Cadangan Auth Hook: Authentication > Hooks > Before User Created.
-- Hook memakai bentuk input/output resmi Supabase dan mengembalikan input bila lolos.
create or replace function public.check_signup_allowed_hook(input jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  signup_email text := lower(input #>> '{user,email}');
begin
  if signup_email is null or not exists (
    select 1 from public.allowed_emails where email = signup_email
  ) then
    raise exception 'Email belum diizinkan mendaftar';
  end if;
  return input;
end;
$$;

grant usage on schema public to supabase_auth_admin;
grant execute on function public.check_signup_allowed_hook(jsonb) to supabase_auth_admin;
