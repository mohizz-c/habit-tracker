# HabitFlow v4 – Full-Stack Habit Tracker

Node.js · Express · MongoDB · vanilla JS · Docker · Prometheus/Grafana.
v4 keeps every v3 feature (login/registration/profile, habit add/edit/delete, streaks, heatmap, analytics, journal & mood,
achievements, reminders, CSV export, dark mode, Docker, MongoDB, Prometheus, Grafana) and adds the features below.

## New in v4

| Feature | How it works |
|---|---|
| **Email verification** | Registration e-mails a one-time link (`/#verify=…`, 24 h, only a SHA-256 hash is stored). Optional `EMAIL_VERIFICATION_REQUIRED=true` blocks login until verified. Changing your e-mail requires verifying again. |
| **Forgot / reset password** | "Forgot password?" → e-mailed link (1 h, single use). The answer is identical for unknown addresses (no account discovery). A reset ends all other sessions. |
| **CSRF protection** | Session-bound token, required in the `X-CSRF-Token` header on every POST/PUT/PATCH/DELETE (`GET /api/csrf`). The frontend handles it automatically. |
| **Push notifications** | Web Push (VAPID) + service worker. A server scheduler sends reminders in each user's own time zone, even when the browser is closed. Subscription endpoints are limited to real push services (SSRF guard). |
| **AI habit recommendations** | Dashboard card. Works with Anthropic or any OpenAI-compatible API. Only habit names, categories and completion numbers are sent – never name, e-mail or notes. Answers are validated before display. |
| **Tamil + English** | Language switch on the login screen, top bar and Profile; saved to the account. E-mails, push messages and PDF reports follow the user's language. |
| **Weekly / monthly PDF reports** | Progress page → totals, daily chart, per-habit table, insights. |
| **Backup & restore** | *Per user:* Profile → download JSON / restore (merge, or replace with password – old data is removed only after the new data is saved). *Whole database:* `npm run backup` / `npm run restore`, plus an optional scheduled `backup` container. |
| **Advanced analytics** | Progress page: weekday pattern, monthly trend, categories, mood trend, plain-language insights (`GET /api/stats/advanced`). |
| **Better mobile experience** | Installable PWA (manifest, icons, offline start page), safe-area insets, 44 px touch targets, no iOS input zoom, bottom-sheet dialogs. |

## Optional services need configuration (nothing is faked)

E-mail, AI and push need credentials that only you can provide. **Without them the app says so** (the AI card shows
"not configured", push buttons are refused with a clear message, no e-mail is claimed as sent). Profile → *Services on this server* shows the state.

| Service | Variables | Notes |
|---|---|---|
| E-mail | `SMTP_HOST`, `SMTP_FROM`, (`SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`), `APP_URL` | Without SMTP: **development** prints e-mails (with their links) to the server console – never in production. |
| AI | `AI_API_KEY`, `AI_PROVIDER` (`anthropic`/`openai`), `AI_MODEL`, `AI_BASE_URL` | `openai` = any OpenAI-compatible API; `AI_MODEL` required there. |
| Push | `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Needs HTTPS (or localhost). `npm run generate-vapid`. |

### Setting them up securely
1. `cd backend && npm install && npm run setup` – interactive; passwords and keys are typed **hidden**, `SESSION_SECRET` and VAPID keys are generated locally, the file is written with owner-only permissions (0600) and no secret is ever printed. For Docker Compose use `npm run setup -- --file ../.env`.
2. `npm run check-config` shows what is configured (booleans only). Add `-- --smtp`, `-- --ai` or `-- --push` to test the real connection.
3. Secrets can also come from files (`SMTP_PASS_FILE=/run/secrets/smtp_pass`, `AI_API_KEY_FILE`, `VAPID_PRIVATE_KEY_FILE`) for Docker/Kubernetes secrets.
4. Secrets are never sent to the browser, never stored in the database, never logged. `.env` is git- and docker-ignored. Avoid `$` in secrets used through Docker Compose `.env`.
5. Production: `NODE_ENV=production`, HTTPS, a long random `SESSION_SECRET`, `APP_URL=https://your-domain`.

## Run

```bash
# Docker (app + MongoDB + Prometheus + Grafana)
docker compose up --build            # http://localhost:5000   (add --profile backup for daily backups)

# or locally (needs MongoDB)
cd backend && npm install && cp .env.example .env && npm start
```
Tests: `cd backend && npm test` (unit tests need no database; integration tests use an in-memory MongoDB).

### Tamil PDF reports
Need a Tamil font on the server. The Docker image installs Noto Sans Tamil. Locally, put `NotoSansTamil-Regular.ttf` into `backend/assets/fonts/`
(or set `PDF_FONT_TAMIL`). Without a font the report is produced in English and the app tells the user.

### Backups
`npm run backup -- --dir ./backups --keep 14` → gzip file of all collections except sessions (file mode 0600). It contains password **hashes**, e-mails and notes: store it encrypted.
Restore (stop the app first): `npm run restore -- --file backups/<file>.ndjson.gz --yes [--replace]`.

## Folder structure
```
backend/  server.js · scripts/ (setup, check-config, generate-vapid, backup, restore)
          src/{config,models,controllers,routes,middleware,services,i18n}  · tests/ · assets/fonts/
frontend/ index.html · app.js · i18n.js · style.css · sw.js · manifest.webmanifest · icons/
prometheus/ · grafana/ · Dockerfile · docker-compose.yml
```
New Prometheus metrics: `habitflow_emails_sent_total`, `habitflow_push_sent_total`, `habitflow_ai_requests_total`, `habitflow_reports_generated_total`.

## Notes
* Existing accounts show as "not verified" after upgrading; enforcement is off by default.
* Tamil text was written for this release – please have a native speaker review it. Text without a Tamil entry stays in English.
* Reminders: the in-page alerts of v3 still work; with push enabled on a device the duplicate browser pop-up is skipped.
