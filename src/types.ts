export type UserRole = "ADMIN" | "AUDITOR" | "TECHNICIAN";

export interface User {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  date_joined?: string;
}

export interface Pallet {
  id: number;
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  location_code: string | null;
  is_active: boolean;
  loaded_at: string;
  loaded_by_username: string | null;
}

export type CellStatus = "TRANSFER_POINT" | "FREE" | "OCCUPIED";

export interface WarehouseLocation {
  code: string;
  column: string;
  row: number;
  is_transfer_point: boolean;
  status: CellStatus;
  pallet: Pallet | null;
}

export interface Shuttle {
  identifier: string;
  status: "IDLE" | "ACTIVE" | "CHARGING" | "MAINTENANCE";
  battery_percent: number;
  current_location: string;
  updated_at: string;
}

export interface WarehouseSummary {
  total_storage: number;
  occupied_count: number;
  free_count: number;
  occupancy_rate_percent?: number;
}

export interface WarehouseMapResponse {
  locations: WarehouseLocation[];
  summary: WarehouseSummary;
  shuttle: Shuttle | null;
}

export interface DailyOccupancySnapshot {
  date: string;
  occupied_count: number;
  free_count: number;
  total_capacity: number;
  source: "SEEDED" | "LIVE";
}

export interface PalletEvent {
  id: number;
  event_type: "LOAD" | "UNLOAD";
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  location_code: string;
  performed_by_username: string | null;
  occurred_at: string;
  details: string;
}

export interface AuditorDashboardResponse {
  summary: WarehouseSummary & { occupancy_rate_percent: number };
  history_7_days: DailyOccupancySnapshot[];
  active_pallets: Pallet[];
  recent_events: PalletEvent[];
}
