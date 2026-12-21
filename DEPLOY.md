# Deploying Self Study Spaces (SSS)

Follow these steps to connect Supabase and publish SSS publicly on **Vercel** or **GitHub Pages**.

---

## 1. Set Up Supabase (Database, Auth & Photo Storage)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New Query**, paste the entire contents of `supabase/schema.sql`, and click **Run**.
   - Creates `profiles`, `study_spaces`, `reviews`, and `spot_photos` tables.
   - Enables Row Level Security (RLS) policies on all tables.
   - Creates the public `spot-photos` Storage bucket with upload/delete RLS rules.
   - Seeds the 8 initial Seattle University study spaces (including **1st Floor Casey Building** at `41 / 50`).
3. Enable instant Username-Only Sign Up:
   - Go to **Authentication → Providers → Email**.
   - Turn **OFF** **"Confirm email"** and click **Save** (SSS maps usernames to an internal synthetic address so students never need to enter an email).
4. Copy your project credentials from **Project Settings → API**:
   - **Project URL** (`VITE_SUPABASE_URL`)
   - **anon / public key** (`VITE_SUPABASE_ANON_KEY`)

---

## 2. Run Locally

```bash
cp .env.example .env
# Paste your VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY into .env

npm install
npm run dev
```

---

## 3. Deploy to Vercel (Recommended)

1. Push this repository to GitHub.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Under **Environment Variables**, add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Click **Deploy**. `vercel.json` handles SPA routing automatically.

---

## 4. Deploy to GitHub Pages

1. In your GitHub repository, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Go to **Settings → Secrets and variables → Actions** and add two repository secrets:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. Push to `main` (or trigger **Actions → Deploy Self Study Spaces to GitHub Pages → Run workflow**).
   - `.github/workflows/deploy.yml` automatically sets `VITE_BASE_PATH=/<repo-name>/` so all assets resolve cleanly.
