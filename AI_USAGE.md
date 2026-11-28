# AI Usage & Engineering Verification (`AI_USAGE.md`)
## Development Environment & Tooling
- **Primary Editor**: Visual Studio Code (VS Code)
- **AI Assistance**: Used an AI coding assistant selectively during development inside VS Code as a productivity aid for initial boilerplate scaffolding, Tailwind CSS layout refinement, edge-case brainstorming, and documentation formatting. All architecture, data modeling, permission boundaries, concurrency safeguards, and final code reviews were owned and verified directly.
## Tasks Supported
- **Initial Scaffolding**: Speeding up repetitive Django serializer/view boilerplate and TypeScript interface definitions.
- **UI Styling & Responsiveness**: Iterating on Tailwind CSS utility classes, custom scrollbars, and responsive breakpoints for the 5×5 warehouse grid.
- **Test & Documentation Drafting**: Structuring Playwright E2E test scenarios and organizing `README.md` / `DESIGN.md` checklists.
## Verification & Concrete Corrections
Every generated snippet was reviewed, tested, and adjusted locally:
1. **Backend & Concurrency Verification**:
   - Verified `python manage.py makemigrations`, `migrate --noinput`, and `python manage.py test warehouse` (5/5 tests passing).
   - Enforced `transaction.atomic()` with `select_for_update()` and a partial `UniqueConstraint` on active pallet numbers in `LoadPalletView` / `UnloadPalletView` to prevent race conditions and block storage on transfer point `A1`.
2. **Frontend Build & UI Fixes**:
   - Verified `tsc -b && vite build` with zero TypeScript errors.
   - Moved modal dialogs (`LoadPalletModal` and password reset modal) to `createPortal(..., document.body)` after spotting that CSS transform animations on parent containers clipped `position: fixed` backdrops.
   - Added `min-w-0` grid constraints and compact mobile topbar sizing after Playwright's `375×812` viewport check caught horizontal overflow.
   - Added automatic JWT access-token refresh on `401` responses in `src/api/client.ts`.
3. **End-to-End Verification**:
   - Ran `npm test` (Playwright Chromium, 4/4 tests passing) against locally running Django and Vite servers using disposable `EVAL_*` environment variables, covering load/unload with `< 5s` cross-session sync, auditor read-only dashboard, admin user lifecycle, and mobile responsiveness.
## Remaining Uncertainty
- Free-tier hosted infrastructure (such as Render cold starts) may introduce brief latency on the first request after idle periods, which is outside local test timing.
