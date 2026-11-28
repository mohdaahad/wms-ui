# Design & Engineering Decisions (`DESIGN.md`)

## 1. Interpretation of the Brief

The warehouse is modelled as a 5×5 grid (`A1`–`E5`) where `A1` is the transient transfer point and the remaining 24 cells (`A2`–`E5`) are single-pallet storage locations. Operations complete atomically in the database to represent immediate palletization at `A1` and shuttle transfer without physical hardware simulation.

## 2. Architecture & Data Relationships

- **Backend**: Django 5.1 + Django REST Framework + SimpleJWT (`wms-api`).
  - `User` (`AbstractUser` subclass): Stores `role` (`ADMIN`, `AUDITOR`, `TECHNICIAN`).
  - `WarehouseLocation`: 25 persistent grid cells (`code`, `column`, `row`, `is_transfer_point`).
  - `Pallet`: Active and historical pallets. Active pallets hold a `OneToOneField` to `WarehouseLocation` (`is_active=True`). Unloading clears `location`, sets `is_active=False`, and records `unloaded_at` / `unloaded_by` so audit history is preserved. A partial `UniqueConstraint` ensures no two active pallets share a `pallet_number`.
  - `Shuttle`: Persisted shuttle record (`SH-01`, `status`, `battery_percent`, `current_location`).
  - `PalletEvent`: Immutable audit log of `LOAD` and `UNLOAD` operations.
  - `DailyOccupancySnapshot`: Daily occupied/free counts out of 24 storage slots.
- **Frontend**: React 18 + TypeScript + Vite (`wms-ui`).
  - Role-aware routing and UI controls backed by server-side DRF permission classes (`IsAdminRole`, `IsAuditorOrAdmin`, `IsTechnicianOrAdmin`).

## 3. Historical Chart Definition

The Auditor Dashboard's 7-day chart displays `DailyOccupancySnapshot` records for `[today - 6 days .. today]`:

- **Past 6 days (`today - 6` through `today - 1`)**: Seeded by `seed_demo` as representative end-of-day occupied/free counts out of 24 storage locations (`source = "SEEDED"`).
- **Today**: Always synchronized with live warehouse stock (`Pallet.objects.filter(is_active=True).count()`, `source = "LIVE"`). Whenever a technician loads or unloads a pallet, today's snapshot updates immediately so the chart reflects current state alongside historical context.

## 4. Validation, Concurrency & Failure Handling

- **Transfer Point Protection**: Backend rejects `load` and `unload` requests targeting `A1` (`400 Bad Request`).
- **Concurrency Control**: `load` and `unload` wrap `WarehouseLocation` and `Pallet` queries in `transaction.atomic()` with `select_for_update()` plus database `OneToOneField` and partial `UniqueConstraint` guards, returning `409 Conflict` if two technicians target the same cell simultaneously.
- **Self-Lockout Prevention**: Admins cannot delete their own account, deactivate themselves, or remove their own `ADMIN` role.
- **Cross-Session Sync**: The Warehouse Map polls `/api/warehouse/map/` every 3 seconds while the browser tab is visible, ensuring changes from other sessions appear within the 5-second requirement.

## 5. Trade-offs & Deferred Work

- **JWT in `localStorage` vs. HttpOnly Cookies**: Chosen to support cross-origin hosted deployments (separate UI/API domains) without third-party cookie restrictions.
- **Polling vs. WebSockets**: 3-second polling meets the 5-second sync requirement with zero extra broker/ASGI infrastructure; WebSockets (Django Channels) are deferred.
- **Pagination**: Active pallets and event logs currently return all active pallets (max 24) and the latest 30 events; full server-side pagination would be needed if event volume grows large.
