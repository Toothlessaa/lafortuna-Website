# e-Barangay La Fortuna

Official React Vite TypeScript website for Barangay La Fortuna with public information pages, document requests, Supabase Auth admin login, and admin management tools.

## Setup

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env`
3. Add your Supabase project values:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

4. Run locally: `npm run dev`
5. Build for Netlify: `npm run build`

## Supabase

Run `supabase-schema.sql` in the Supabase SQL editor, then run `supabase-rls-policies.sql` so public pages and admin actions are allowed by Row Level Security. Create storage buckets named `valid-ids` and `announcement-images`, or update the bucket names in `src/lib/supabaseClient.ts`.

Keep `valid-ids` private because it stores resident ID photos. The admin dashboard opens valid IDs using short-lived signed URLs.

You can also run `supabase-storage-setup.sql` in the Supabase SQL editor to create the storage buckets and basic upload/read policies.

Admin login uses Supabase Auth. Create the admin account in `Authentication > Users`, then add that user's ID and email to the `admin_users` table.

```sql
insert into admin_users (user_id, email)
values ('PASTE_AUTH_USER_ID_HERE', 'admin@lafortuna.gov');
```

## Netlify

The file `public/_redirects` is included for React Router support:

```txt
/* /index.html 200
```

Use `npm run build` as the build command and `dist` as the publish directory.

## Official Photos

Put official photos in `public/assets/officials`. Example: `public/assets/officials/captain.jpg`.

Then use this value in the Admin Dashboard `Photo URL` field:

```txt
/assets/officials/captain.jpg
```

## Announcement Images

Put announcement or news images in `public/assets/announcements`. Example: `public/assets/announcements/cleanup-drive.jpg`.

You can also upload announcement images from your computer in the Admin Dashboard. For this, create a public Supabase Storage bucket named `announcement-images`.

Then use this value in the Admin Dashboard `Image URL` field:

```txt
/assets/announcements/cleanup-drive.jpg
```
