# FitTracker Next + Supabase + PWA

## 1) Local dev
- Install Node.js, Git, VS Code
- `npm i`
- Create a Supabase project
- In Supabase SQL editor run `schema.sql`
- Create `.env.local` with:
  - `NEXT_PUBLIC_SUPABASE_URL=...`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY=...`
- `npm run dev`

## 2) PWA
- Manifest and service worker in `public/`
- Open in Android Chrome and install

## 3) Deploy on Vercel
- Push to GitHub
- Import to Vercel
- Set env vars
- Deploy

## 4) Optional Android APK
- `npm i @capacitor/core @capacitor/cli`
- `npx cap init fittracker com.example.fittracker`
- `npx cap add android`
- Build in Android Studio
