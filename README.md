# YuriBuild portfolio workspace

This repository contains three independently runnable applications:

- `client/` — existing public React + Vite portfolio (port 3000)
- `admin/` — separate React + Vite admin dashboard (port 5174)
- `backend/` — FastAPI API shared by the public site and admin (port 8000)
- `supabase/migrations/` — PostgreSQL schema for portfolio content

## 1. Public website

From the repository root:

```powershell
npm install
npm run dev
```

Open http://localhost:3000. The public site reads published CMS entries from `VITE_API_URL`. If the API is unavailable, the existing page and safe sample project content remain visible.

## 2. Supabase setup

1. Create a Supabase project.
2. Open SQL Editor and run `supabase/migrations/202611190001_initial_portfolio_cms.sql`.
3. If the project database was already initialized, run `supabase/migrations/202611220003_add_testimonials.sql` to enable testimonials.
4. Run `supabase/migrations/202611230001_refresh_portfolio_copy.sql` to publish the recruiter-ready starter copy, categorized skills, and structured Experience / Education / Achievements / Writing entries. Replaced placeholder records are kept in the CMS as unpublished entries; no records or uploaded media are deleted.
5. In Supabase Authentication, create your administrator user. Copy that user's UUID.
6. Copy `backend/.env.example` to `backend/.env` and fill in the project URL, service-role key, anon key, and administrator UUID. **Never expose the service-role key to either frontend.**
7. Copy `admin/.env.example` to `admin/.env.local` and fill in the Supabase URL, anon key, and API URL. The anon key is designed for browser use; the service-role key is not.
8. Open `supabase-setup.sql`, replace every `YOUR_ADMIN_EMAIL` with the exact administrator sign-in email, and run it in the Supabase SQL Editor. Sign out of the admin dashboard and sign back in afterward.

The content table has RLS enabled and no direct client policies. All content reads and writes go through FastAPI. The API verifies the Supabase access token and allows writes only for the configured `ADMIN_USER_ID`.

## 3. FastAPI backend

In a separate terminal:

```powershell
cd backend
py -m venv .venv
.venv\Scripts\Activate.ps1
py -m pip install -r requirements.txt
Copy-Item .env.example .env
# Fill backend/.env before starting
py -m uvicorn app.main:app --reload --port 8000
```

Health check: http://localhost:8000/api/health

## 4. Admin dashboard

In another terminal:

```powershell
cd admin
npm install
Copy-Item .env.example .env.local
# Fill admin/.env.local before starting
npm run dev
```

Open http://localhost:5174 and sign in with the administrator user created in Supabase Auth. The dashboard supports content search and filters, bulk publish/unpublish/delete, drag-and-drop or keyboard-accessible reorder controls, admin previews, JSON backups, a dark theme, and a Ctrl+K command search. Project rows can show an image thumbnail and technology tags, and provide publish status, featured controls, last-updated dates, and a live-demo link when configured. Save a project's **Thumbnail image** and **Project URL** in the editor; the public card displays the saved image, and its title or arrow opens the project link. Project metadata can also include `image_url` (or `thumbnail_url`) and `featured`; featured projects are shown first on the public portfolio. **Profile / About** manages identity and bio details; **Social links** manages the Resume PDF, GitHub, LinkedIn, X/Twitter, Instagram, YouTube, Website, and optional **All projects page** link. The Resume appears in the header; configured social links appear in the Contact section.

The activity log and unfinished editor drafts are stored only in the current browser. Profile photos, resume PDFs, site logo, favicon, social-share image, and content-section images can be uploaded and displayed where applicable. Testimonials are published through the CMS content API.
Public skills appear as compact interactive pills grouped into Languages, Backend, and AI & Tools; selecting one opens its title, summary, and description. Project titles and other published CMS cards open the same editorial detail popup, including available images and metadata.

## Content data conventions

Every content record has `title`, optional `subtitle` and `body`, plus a flexible `data` JSON object. Suggested keys:

- Projects: `technologies` (string array), `github_url`, `demo_url` (also set by the admin editor's Project URL field), `tone`, `image_url` or `thumbnail_url`, `featured` (boolean)
- Skills: `category`, `level`, `icon`
- Experience: `organization`, `location`, `start_date`, `end_date`, `current`, `highlights`
- Education: `institution`, `qualification`, `start_date`, `end_date`
- Achievements: `issuer`, `date`, `credential_url`
- Blog: `slug`, `cover_image`, `published_at`, `reading_time`
- Testimonials: client name as `title`, role/company as `subtitle`, review as `body`, optional `rating` and client photo

Only records marked published are returned by the public content endpoint. Empty CMS sections stay hidden on the public site.

## Deployment shape

Deploy the three apps separately, for example:

- Public frontend: `www.your-domain.com`
- Admin frontend: `admin.your-domain.com`
- FastAPI: `api.your-domain.com`

Set production CORS origins in `backend/.env`. Configure each frontend's `VITE_API_URL` to the API origin. Keep the admin dashboard private through Supabase Auth and the API's administrator UUID allowlist.

## Current implementation boundary

This is the first working CMS foundation, not a finished production release. Contact-message management and deployment automation are not implemented yet. The current editor supports generic content records and JSON metadata.
