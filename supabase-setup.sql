-- Run this once in Supabase SQL Editor before using the admin dashboard.
-- Then create the admin account in Authentication > Users and add its user ID
-- to public.site_admins using the final INSERT statement below.

create table if not exists public.site_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.site_admins enable row level security;
revoke all on table public.site_admins from anon, authenticated;

create or replace function public.is_site_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.site_admins
    where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_site_admin() from public, anon;
grant execute on function public.is_site_admin() to authenticated;

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  content_type text not null check (content_type in ('project', 'blog')),
  title text not null check (char_length(title) between 1 and 200),
  excerpt text not null default '' check (char_length(excerpt) <= 320),
  content_html text not null check (char_length(content_html) <= 262144),
  category text not null default '',
  location text not null default '',
  year text not null default '',
  author text not null default '',
  published_on date,
  cover_image_url text not null default '',
  published boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.posts enable row level security;

grant select on table public.posts to anon, authenticated;
grant insert, update, delete on table public.posts to authenticated;

drop policy if exists "Public reads published posts" on public.posts;
create policy "Public reads published posts"
  on public.posts for select
  to anon, authenticated
  using (published);

drop policy if exists "Admins read all posts" on public.posts;
create policy "Admins read all posts"
  on public.posts for select
  to authenticated
  using ((select public.is_site_admin()));

drop policy if exists "Admins insert posts" on public.posts;
create policy "Admins insert posts"
  on public.posts for insert
  to authenticated
  with check ((select public.is_site_admin()));

drop policy if exists "Admins update posts" on public.posts;
create policy "Admins update posts"
  on public.posts for update
  to authenticated
  using ((select public.is_site_admin()))
  with check ((select public.is_site_admin()));

drop policy if exists "Admins delete posts" on public.posts;
create policy "Admins delete posts"
  on public.posts for delete
  to authenticated
  using ((select public.is_site_admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'content-images',
  'content-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/gif', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public reads content images" on storage.objects;
create policy "Public reads content images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'content-images');

drop policy if exists "Admins upload content images" on storage.objects;
create policy "Admins upload content images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'content-images' and (select public.is_site_admin()));

drop policy if exists "Admins update content images" on storage.objects;
create policy "Admins update content images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'content-images' and (select public.is_site_admin()))
  with check (bucket_id = 'content-images' and (select public.is_site_admin()));

drop policy if exists "Admins delete content images" on storage.objects;
create policy "Admins delete content images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'content-images' and (select public.is_site_admin()));

-- After creating the admin user in Supabase Auth, replace the UUID and run:
-- insert into public.site_admins (user_id) values ('ADMIN_AUTH_USER_UUID');
