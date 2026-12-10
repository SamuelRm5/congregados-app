# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Church prayer app ("Congregados"). Two parts only: a public form where people submit prayers (`/prayers`) and a private admin view (`/app/prayers`) that lists them, formats them with AI and exports them to PowerPoint. Spanish-language UI.

## Tech Stack

- **Monorepo:** npm workspaces (`frontend/`, `backend/`)
- **Frontend:** React 19 + Vite 7 + Tailwind CSS v4 + React Router v7
- **Backend:** NestJS v11 + TypeORM v0.3 + MySQL 8 (Docker)
- **Auth:** single shared password (`ACCESS_PASSWORD` env var) → JWT valid 365 days; login rate-limited to 5 attempts / 15 min per IP

## Commands

### Development
```bash
npm run db:up          # Start MySQL via Docker (port 3307)
npm run dev            # Run both frontend (:5173) and backend (:3000) concurrently
npm run dev:frontend   # Frontend only
npm run dev:backend    # Backend only
```

### Build
```bash
npm run build          # Build frontend → backend
```

### Lint
```bash
cd frontend && npm run lint        # ESLint (flat config)
cd backend && npm run lint         # ESLint + Prettier (auto-fix)
cd backend && npm run format       # Prettier only
```

### Test
```bash
cd backend && npm test             # Jest unit tests
cd backend && npm run test:watch   # Jest watch mode
cd backend && npm run test:cov     # Jest with coverage
cd backend && npm run test:e2e     # E2E tests (jest-e2e.json config)
```

## Architecture

### Frontend (`frontend/src/`)
- **Entry:** `main.tsx` → `App.tsx` (wraps AuthProvider + RouterProvider + Toaster)
- **Routing:** `routes/index.tsx` — public `/prayers` and `/login`; private `/app/prayers` wrapped in `ProtectedRoute`
- **Auth:** `contexts/AuthContext.tsx` stores only the token in localStorage; `lib/api.ts` redirects to `/login` on 401
- **PowerPoint export:** `lib/exportPrayersToPptx.ts`
- **UI primitives:** `components/ui/` (Button, Card, Input, Badge, LoadingSpinner)

### Backend (`backend/src/`)
- **Bootstrap:** `main.ts` — global `/api` prefix, ValidationPipe (whitelist + transform + forbidNonWhitelisted), CORS
- **Modules:** AuthModule (global; exports `AuthGuard`), PrayersModule
- **Auth flow:** POST `/api/auth/login` `{ password }` → `{ accessToken }` → Bearer header; `AuthGuard` protects private endpoints
- **Env vars:** `DATABASE_URL`, `JWT_SECRET`, `ACCESS_PASSWORD`, `AI_GATEWAY_API_KEY`, `PORT`, `FRONTEND_URL`, `NODE_ENV`

### Database
- Only one table: `prayers` (entity at `backend/src/entities/prayer.entity.ts`)
- TypeORM `synchronize: true` outside production; it never drops tables
- `backend/sql/drop-legacy-tables.sql` removes the tables of retired modules (run once per database, manually)
- `backend/sql/add-prayer-excluded.sql` adds the `excluded` column (needed in production, where synchronize is off)

## Production Server

Read `docs/SERVIDOR.md` before any work on production: how to SSH into the server from Windows, the other apps sharing it, Congregados' PM2/nginx/MySQL setup, backups, deploy steps and known incidents. The file is local-only (listed in `.git/info/exclude`, never pushed); if it is missing on this machine, ask the user instead of guessing.

## Skills (`.claude/skills/`)

### `vercel-react-best-practices`
React performance optimization rules from Vercel Engineering (58 rules, 8 categories). **Apply when writing, reviewing, or refactoring any React/frontend code.** Key categories by priority:
1. **CRITICAL:** Eliminate waterfalls (`async-*` rules — Promise.all for independent ops, defer await, Suspense boundaries)
2. **CRITICAL:** Bundle size (`bundle-*` rules — avoid barrel imports, dynamic imports for heavy components, defer third-party libs)
3. **HIGH:** Server-side performance (`server-*` rules)
4. **MEDIUM:** Re-render optimization (`rerender-*` rules — derived state without effects, functional setState, lazy state init, memo correctly)
5. **MEDIUM:** Rendering performance (`rendering-*` rules — conditional render with ternary not &&, content-visibility, hoist static JSX)
6. **LOW-MEDIUM:** JS performance (`js-*` rules — hoist RegExp, Set/Map for lookups, combine iterations, early exit)

Full rule details: `.claude/skills/vercel-react-best-practices/rules/*.md`
Compiled reference: `.claude/skills/vercel-react-best-practices/AGENTS.md`

### `frontend-design`
Creative, production-grade UI design guidelines. **Apply when building new pages, components, or styling UI.** Core principles:
- Choose a **bold, intentional aesthetic direction** — never default to generic AI patterns
- **Typography:** Distinctive font choices (this project uses Playfair Display + Lora + Fira Code)
- **Color:** Dominant colors with sharp accents (Navy/Cream/Amber palette)
- **Motion:** CSS animations, staggered reveals, scroll-triggered effects, hover states
- **Spatial composition:** Asymmetry, overlap, generous negative space or controlled density
- **Backgrounds:** Atmosphere and depth — gradient meshes, noise textures, layered transparencies
- **Avoid:** Inter/Roboto/Arial, purple gradients on white, cookie-cutter layouts

## Responsive Design (REQUIRED)

The entire application must be fully responsive and mobile-friendly. Content is reviewed from phones.
- **Page padding:** Always use `px-4 sm:px-6` — never `px-6` alone
- **Headings:** Use `text-2xl sm:text-3xl` for page titles on mobile
- **Horizontal groups:** Use `flex-col sm:flex-row` for rows that may overflow on small screens
- **Private layout sidebar:** Collapses to a hamburger drawer on mobile (`< md`). Never assume sidebar is always visible.
- **Mental model:** Design for 375px viewport width first

## Key Conventions

- **No `any` type:** Never use `any` in TypeScript — use specific types, `unknown`, generics, or `Omit<T, K>` / `Partial<T>`. This applies to both frontend and backend.
- **NestJS package versions:** `@nestjs/config` must be v4.x (v3.x is incompatible with NestJS v11); `@nestjs/typeorm` v11.x; `typeorm` v0.3.x; `mysql2` driver required
- **Transposition is client-side only** — no backend endpoint for it
- **Tailwind v4:** Custom theme defined via `@theme {}` block in `frontend/src/index.css`, not `tailwind.config.js`
- **Design tokens:** Navy `#1e293b`, Cream `#faf7f2`, Amber `#d4a853`; fonts: Playfair Display (headings), Lora (body)
- **Vite proxy:** `/api` requests proxy to `localhost:3000` in dev
- **Backend validation:** Global ValidationPipe with whitelist strips unknown properties; all DTOs use class-validator decorators
