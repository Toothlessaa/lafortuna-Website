# e-Barangay La Fortuna

Official React Vite TypeScript website for Barangay La Fortuna with public information pages, document requests, Supabase Auth admin login, and admin management tools.

## Setup

1. Use Node.js 22.13+ and install dependencies: `npm ci`
2. Copy `.env.example` to `.env`
3. Add your Supabase project values:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

4. Run locally: `npm run dev`
5. Build for Netlify: `npm run build`

## Supabase V2

Use a **new, empty Supabase project**. [Deployment and migration guide](docs/supabase-v2.md) covers the connection, staff setup, role assignments and legacy import. The scripts apply `supabase/migrations` in order. No SQL editor or Docker is required.

```sh
npm run db:test   # local, synthetic data
npm run db:plan   # preview the target and pending files
npm run db:push   # apply pending migrations transactionally
```

The database URI belongs only in the local, ignored `.env`. Frontend hosting needs only the public project URL and publishable key. Run the database setup before switching clients to V2.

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

The content manager can also upload announcement images using the `announcement-images` bucket provisioned by the migrations.

Then use this value in the Admin Dashboard `Image URL` field:

```txt
/assets/announcements/cleanup-drive.jpg
```
