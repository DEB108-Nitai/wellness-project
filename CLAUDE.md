# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Start here
- `docs/PROGRESS.md` is the handover document: phase status, fault table, pending work, owner decisions, items waiting on the owner. Read it before starting work and update it at the end of each phase.
- `docs/PRD.md` is the plan of record (requirements IDs like AUTH-*, TEST-*, RES-*, CH-*, ADM-*). Follow it; clarify deviations with the owner.
- Working rule: present the plan for each phase/step and get the owner's approval **before** building. Never commit without their OK.

## Hard constraints
- Production host is DreamHost shared hosting: **PHP 8.2 + MySQL only. Node never runs on the server.** Node is used only to build the frontend (`dist/`) and for local E2E scripts.
- No Composer. Third-party PHP code is vendored in `api/lib/` (PHPMailer) and loaded by `api/bootstrap.php`.
- One domain serves both the SPA and `/api`.
- Do not touch the `wellness` / `wellness_test` databases — they belong to a different project (`htdocs/wellness-project`). This project uses `transenigma` and `transenigma_test`. The old `wellness16pf` / `wellness16pf_test` are a pre-rename backup (2026-10-09) — do not use them.
- Secrets (DB password, `app.secret`, SMTP, Google OAuth) live only in git-ignored `api/config/config.local.php` (template: `config.example.php`). Never ask for them in chat.

## Commands
PHP is XAMPP's: `C:\xampp\php\php.exe` (also `php` if on PATH).

| Task | Command |
|---|---|
| Frontend dev server (http://localhost:3000, this PC only; proxies `/api` to XAMPP Apache). `npm run dev:lan` for a phone on Wi-Fi | `npm run dev` |
| Type-check (the only "lint") | `npm run lint` |
| Production build | `npm run build` |
| All API tests (wipes and re-migrates `transenigma_test`) | `php api/tests/run.php` |
| Single API test file (substring match on filename) | `php api/tests/run.php Scoring` |
| Apply migrations / status / rebuild from scratch | `php api/bin/migrate.php` / `--status` / `--fresh` |
| Create or promote an admin | `php api/bin/create-admin.php you@example.com "Name"` |
| Daily housekeeping | `php api/bin/cron-daily.php` |
| Send queued newsletter emails (cron every 10 min on the server) | `php api/bin/send-newsletters.php` |
| Build the live update package (from a clean commit) | `bash deploy/build-package.sh` → `build/transenigma-update.tar.gz` |
| Browser E2E (needs XAMPP + `npm run dev` + Chrome) | `node tests/e2e/guest-flow.mjs`, `node tests/e2e/admin-flow.mjs` (full admin loop; more in `tests/e2e/README.md`) |

E2E scripts create real rows in `transenigma` (`@example.com` accounts) — clean them up afterwards (see `docs/PROGRESS.md`). If Apache serves the project elsewhere, set `TRANSENIGMA_API_TARGET` in `.env.local`. Full setup: `docs/DEVELOPMENT.md`. Deploying to DreamHost: `docs/DEPLOY.md` (scripts in `deploy/`). The site is live at https://transenigma.com; company handover: `docs/HANDOVER.md`.

## Architecture

### Backend (`api/`)
- `index.php` is the only HTTP-reachable file (`.htaccess` denies everything else). It loads `bootstrap.php` (PSR-4-style autoload for `Transenigma\` → `api/src/`) and dispatches via `Core\Kernel`.
- `routes.php` is the route table. Each route carries options: `auth` (`null|'user'|'admin'`), `maintenance` (blocked in maintenance mode, default true), `csrf` (default true on non-GET). Router supports `{param:regex}` placeholders.
- Kernel runs guards in order: maintenance → CSRF (`X-CSRF-Token` header + Origin check) → auth. Errors are thrown as `Core\HttpException` and rendered as the JSON envelope `{ok:true,data}` / `{ok:false,error:{code,message,fields}}`.
- Layering: `Controllers` (validate input with `Core\Validator`, shape responses) → `Services` (business logic) → `Repositories` / PDO via `Core\Database`.
- Sessions: HttpOnly `te_sid` cookie, SameSite=Lax; `users.session_version` invalidates sessions on password change. Guests own assessment sessions via a hashed HttpOnly `te_guest` cookie; these are claimed into the account at sign-in.
- Rate limiting is stored in MySQL; IPs are stored only as HMAC hashes. Security-relevant actions go through `AuditService`.
- Email: `Services\Mailer` + templates in `api/templates/email/`. When `mail.host` is empty, emails are written to `api/storage/mail/` (open verification/reset links from there).
- Non-owners of a resource get 404, not 403. Guest results are locked (401 `RESULTS_LOCKED`) until sign-up.
- Admin API: every route under `/admin/*` uses the `$admin` option. `AuthorizationTest` and `tests/e2e/admin-flow.mjs` check that non-admins get 403 on all of them. Every admin write is audited. CSV exports stream through a shared helper (BOM, formula-neutralised cells).
- Admin two-step sign-in (ADM-12): after a password or Google sign-in, an admin stays "pending" (`Session` `auth_pending`) until a TOTP or recovery code passes (`TwoFactorService`, `Support\Totp`). The TOTP secret is encrypted with a key derived from `app.secret`, so **changing `app.secret` means every admin enrols again**. Recovery path: `php api/bin/create-admin.php <email> --reset-2fa`.
- Exactly one **primary admin** (`users.is_primary_admin`, unique `primary_lock`). Only the primary admin adds, removes or hands over admin rights, each with a fresh code (`confirmCode`). `create-admin.php --primary` makes one from the server.
- Visitor counter: `POST /api/visit` stores a daily-rotating HMAC of IP + user-agent, never a cookie or raw IP. It skips `/admin*`, bots and automated browsers. Cron rolls raw rows into `daily_visits` and deletes them after 90 days.
- Uploads (consultancy images) go to `paths.uploads` (default `<webroot>/uploads`, git-ignored, scripts blocked by its `.htaccess`). Keep this folder on redeploy.

### Scoring (16PF)
- 163 IPIP items + 3 attention checks. Norms derived from Open Psychometrics data; source of truth is `docs/scoring/` (`norms.json`, `ipip16_items.tsv`, `reference_scoring.py`, `golden.json`).
- Active norm set `ipip16-op2019-v2`: factor sten read from `factor_stens` (built from the real distribution by `derive_norms.py` → `stens.json` → `database/tools/build-sten-seed.php` → migration 027). The old `v1` (sten = clamp(round(2z + 5.5)), half away from zero) still scores nothing new but stays for old sessions. Bands low 1–3 / average 4–7 / high 8–10. Global domains are signed factor composites normed separately and use 2z + 5.5 in both (`ScoringService`).
- `ScoringTest` checks the PHP engine against golden cases from the independent Python reference for both versions (`golden.json` v1, `golden_v2.json` v2) — keep them in agreement. `tests/e2e/scoring-v2.mjs` takes a real respondent's answers through the site.

### Database (`database/`)
- Versioned SQL migrations in `database/migrations/NNN_*.sql`, applied by `api/src/Migrations/Migrator.php`. Never edit an applied migration; add a new one.
- `002_reference_data.sql` is **generated** by `php database/tools/build-seeds.php` from `docs/scoring/` and `database/tools/factors_content.json`. New item/norm data goes in a new migration with a new version.

### Frontend (`src/`, React 19 + Vite + Tailwind 4 + react-router 7)
- `src/api/client.ts` is the fetch wrapper: unwraps the envelope, fetches/attaches the CSRF token automatically. Per-domain modules (`auth.ts`, `assessment.ts`, `challenge.ts`, `site.ts`, `admin.ts`) define typed calls.
- Global state: `context/AuthContext`, `ActiveSessionContext` (in-progress test), `SettingsContext` (public site settings, maintenance). `hooks/useAutosave.ts` batches answers with an offline queue.
- Pages in `src/pages/` (auth, test, results, account); route paths in `src/lib/routes.ts`. The home page sections and admin portal live in `src/components/views/`; admin panels in `src/components/admin/`.
- 60-Day Challenges: three programs in fixed order TTI (Program 01), STI (02), PTI (03) (owner, 2026-12-20), defined in `src/api/challenge.ts` (`PROGRAMS`) and the DB enum `challenge_registrations.program`. All three share the TTI layout; program copy is owner-approved — don't rewrite it. After registration the UI shows only "Registered successfully".
- Every page except the home page is lazy-loaded through `lib/lazyPage.ts` (reloads once if a tab outlives a redeploy), so the main bundle stays under 500 KB. Admin CSV exports are written by `api/src/Support/Csv.php`.
- Roles are `user` and `admin` only (plus the primary-admin flag above). Admin screens are a lazy-loaded bundle (`src/components/admin/AdminApp.tsx`, routes `/admin/*`); shared admin UI pieces live in `src/components/admin/ui.tsx`, and the hand-drawn SVG charts in `charts.tsx`.
