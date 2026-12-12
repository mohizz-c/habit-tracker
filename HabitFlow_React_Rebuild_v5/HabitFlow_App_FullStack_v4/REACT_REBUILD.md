# HabitFlow React rebuild (v5)

The frontend has been rebuilt with React, Vite, and Lucide icons. The existing Express/MongoDB backend and its API routes are retained, including guest sessions and guest-to-account upgrade (which keeps the same user record and associated habit history).

## Requirements
- Node.js 20 or newer
- MongoDB connection configured in `backend/.env`

## 1. Build the React frontend
Open a terminal in the project folder:

```bash
cd react
npm install
npm run build
```

Vite writes the production React app into `frontend/`, which is the static folder served by Express.

For frontend development with hot reload, run `npm run dev` inside `react` in one terminal. In another terminal, run the backend as described below. The Vite dev server proxies `/api` requests to `http://localhost:5000`.

## 2. Start the backend
In a second terminal:

```bash
cd backend
npm install
npm run dev
```

Open `http://localhost:5000` after the React build has completed.

## Included React screens
- Sign in, create account, and continue as guest
- Dashboard with daily completion and habit metrics
- Habit creation, editing, check-ins, archiving, searching, and deletion
- Seven-day progress chart and per-habit completion breakdown
- Achievement catalogue and earned state
- Reminder creation and deletion
- Light/dark appearance and sign out
- Guest progress upgrade to a registered account

## Notes
- Keep your existing `backend/.env`; do not overwrite it with `.env.example`.
- Guest progress is stored on the server under the guest session. Create an account from **Save progress** before changing browsers/devices.
- The React frontend needs its first Vite build before Express can serve it. The existing legacy frontend files remain in the repository as a reference; they are no longer the intended application UI.
- The build was not run in this environment because dependency installation did not complete here. Run `npm install` and `npm run build` on a machine with npm registry access before launching the app.
