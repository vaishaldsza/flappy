# Supabase Setup for PokéFly – Sky Adventure

## 1. Create Project
1. Go to [supabase.com](https://supabase.com) and create a new project.
2. Copy your **Project URL** and **anon public key** from **Settings → API**.
3. Create `.env.local` in the project root:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

## 2. Run Migration
1. Open the **SQL Editor** in your Supabase dashboard.
2. Paste and execute `supabase/migrations/001_init.sql`.
3. (Optional) Run `supabase/rls_test.sql` to verify Row Level Security isolation.

## 3. Enable Auth Providers
1. Go to **Authentication → Providers**.
2. Enable **Email** (email + password).
3. Enable **Google** (configure OAuth Client ID and Secret from Google Cloud Console).
4. Under **Authentication → URL Configuration**, add your Redirect URLs:
   - `http://localhost:5173`
   - `https://your-vercel-app.vercel.app`

## 4. Security & Anti-Cheat Note
- Only the `anon` key is used on the client; `service_role` is never referenced.
- A database trigger enforces a 5-second rate limit between score submissions per user, and SQL constraints cap scores (`0..100000`).
- **Note:** Because game physics run on the client, a client-side game cannot be made 100% cheat-proof without server-authoritative replay verification.
