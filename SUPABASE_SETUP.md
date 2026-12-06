# Supabase setup

The site uses a public Supabase publishable key in `supabase-config.js`. This key is safe to expose only because database and Storage access are restricted by the policies in `supabase-setup.sql`.

## 1. Create the tables and policies

In the Supabase project, open **SQL Editor**, paste the contents of `supabase-setup.sql`, and run it once.

## 2. Create the admin account

In **Authentication → Users**, add the admin user with the intended email and a unique password. Do not enable public sign-ups.

Copy that user's UUID from the Users list. In SQL Editor, replace the placeholder below with the UUID and run:

```sql
insert into public.site_admins (user_id)
values ('ADMIN_AUTH_USER_UUID');
```

Only UUIDs listed in `site_admins` can create, update, or delete posts and upload images. Public visitors can read published posts and the public image bucket.

## 3. Set the site URL

In **Authentication → URL Configuration**, set the Site URL to:

```text
https://dristhiengineering.com.np
```

Add this redirect URL:

```text
https://dristhiengineering.com.np/admin/dashboard.html
```

## 4. Use the admin

Open `https://dristhiengineering.com.np/admin/login.html` and sign in with the admin account. Blog and project content is stored in Supabase and is shared with public visitors.

The old browser `localStorage` entries are not imported automatically. If there are old posts to keep, re-add them through the dashboard after setup.

Never put a Supabase `service_role` or secret key in this repository. The publishable key in `supabase-config.js` is public; the SQL policies are what protect writes.
