# StudyVault — Your Complete Study Notes Hub

A clean, modern, full-stack academic notes-sharing platform built with **React, TypeScript, Vite, Tailwind CSS, TanStack Query, React Hook Form, Zod, Recharts**, and **Supabase** (Auth, PostgreSQL, Storage, RLS).

## Features

- **Public Landing Page**: Modern hero, student dashboard preview, features, how it works, and auth pages.
- **Authentication & RBAC**: Student registration (never allows client-side admin role selection), login, password reset, and protected routes for `student` and `admin`.
- **Student Portal**: Dashboard, Subjects, Chapter-wise Notes, PDF/Document Viewer (zoom, fullscreen, bookmark, controlled download), Global Search, Bookmarks, Note Requests, Notifications, and Profile.
- **Admin Portal**: Analytics Dashboard (Recharts), Subject/Chapter/Note CRUD, File Upload with validation & progress, Request Management with responses & student notifications, Student Access Management, and Settings.
- **Demo Mode Included**: Runs out of the box with `localStorage`-persisted demo data when `.env` is not configured.

## Quick Start

```bash
npm install
npm run dev
```

### Demo Credentials (when Supabase is not configured)
- **Student**: `student@studyvault.app` (any 6+ char password)
- **Admin**: `admin@studyvault.app` (any 6+ char password)

## Supabase Setup (Production)

1. Create a new project at [supabase.com](https://supabase.com).
2. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
   - Never put `service_role` keys in any `VITE_` variable.
3. Run `supabase/migrations/001_initial_schema.sql` in the Supabase SQL Editor.
   - This creates all 7 tables, indexes, triggers, Row Level Security policies, and the private `study-notes` storage bucket.
4. Register your account via the app, then promote it to admin in SQL:
   ```sql
   update public.profiles set role = 'admin' where email = 'your-email@example.com';
   ```
