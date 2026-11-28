# AI Usage Summary (`AI_USAGE.md`)

## Tools Used

- **Antigravity AI coding assistant**: Used for scaffolding the Django REST Framework API and React + TypeScript frontend, drafting database models/migrations, writing the Playwright E2E test suite, and preparing documentation.

## Verification & Checks Performed

1. **Backend verification**: Executed `python manage.py makemigrations`, `python manage.py migrate --noinput`, and `python manage.py test warehouse` (5 tests covering health check, idempotent `seed_demo`, role-based permissions, load/unload validation, and admin user CRUD).
2. **Frontend build verification**: Verified TypeScript compilation (`tsc -b`) and Vite production bundling (`vite build`).
3. **End-to-end verification**: Executed the Playwright Chromium suite (`npm test`) against locally running Django and Vite servers using disposable `EVAL_*` environment variables, verifying load/unload, 5-second cross-session sync, auditor dashboard, shuttle status, and admin user management.

## Key Engineering Corrections Made During Development

- Configured `wms-api/config/settings.py` to honour `SQLITE_PATH` for local evaluation while supporting `DATABASE_URL` for hosted PostgreSQL.
- Configured `wms-ui/vite.config.ts` to honour `HOST`, `PORT`, `VITE_API_BASE_URL`, `REACT_APP_API_BASE_URL`, and `API_BASE_URL` across both Windows and Linux shells.
- Added partial `UniqueConstraint` and `select_for_update()` locking in `LoadPalletView` / `UnloadPalletView` to prevent race conditions.

## Remaining Uncertainty

- Hosted deployment URLs and cloud provider configuration depend on the target free-tier hosting environment selected at submission time.
