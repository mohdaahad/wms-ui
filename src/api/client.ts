import type {
  AuditorDashboardResponse,
  Shuttle,
  User,
  UserRole,
  WarehouseMapResponse,
} from "../types";

declare const __API_BASE_URL__: string;

const rawBase =
  import.meta.env.VITE_API_BASE_URL ||
  (typeof __API_BASE_URL__ !== "undefined" ? __API_BASE_URL__ : "") ||
  "http://127.0.0.1:8000";

export const API_BASE_URL = rawBase.replace(/\/+$/, "");
const ACCESS_TOKEN_KEY = "wms_access_token";
const REFRESH_TOKEN_KEY = "wms_refresh_token";

export function getStoredToken(): string | null {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getStoredRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setStoredTokens(
  access: string | null,
  refresh?: string | null
): void {
  if (access) {
    localStorage.setItem(ACCESS_TOKEN_KEY, access);
  } else {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
  }
  if (refresh !== undefined) {
    if (refresh) {
      localStorage.setItem(REFRESH_TOKEN_KEY, refresh);
    } else {
      localStorage.removeItem(REFRESH_TOKEN_KEY);
    }
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

let refreshPromise: Promise<string | null> | null = null;

async function tryRefreshAccessToken(): Promise<string | null> {
  const refresh = getStoredRefreshToken();
  if (!refresh) return null;

  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE_URL}/api/auth/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh }),
    })
      .then(async (res) => {
        if (!res.ok) return null;
        const data = (await res.json()) as { access?: string };
        if (data.access) {
          setStoredTokens(data.access);
          return data.access;
        }
        return null;
      })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  requireAuth = true,
  allowRetry = true
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }

  if (requireAuth) {
    const token = getStoredToken();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401 && requireAuth && allowRetry) {
    const nextAccess = await tryRefreshAccessToken();
    if (nextAccess) {
      return request<T>(path, options, requireAuth, false);
    }
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      if (typeof data?.detail === "string") {
        message = data.detail;
      } else if (typeof data === "object" && data !== null) {
        const firstVal = Object.values(data)[0];
        if (Array.isArray(firstVal) && typeof firstVal[0] === "string") {
          message = firstVal[0];
        } else if (typeof firstVal === "string") {
          message = firstVal;
        }
      }
    } catch {
      // keep default message
    }
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return response.json() as Promise<T>;
}

export interface LoginResponse {
  access: string;
  refresh: string;
  user: User;
}

export const api = {
  login(username: string, password: string): Promise<LoginResponse> {
    return request<LoginResponse>(
      "/api/auth/login/",
      {
        method: "POST",
        body: JSON.stringify({ username, password }),
      },
      false
    );
  },

  getMe(): Promise<User> {
    return request<User>("/api/auth/me/");
  },

  getWarehouseMap(): Promise<WarehouseMapResponse> {
    return request<WarehouseMapResponse>("/api/warehouse/map/");
  },

  loadPallet(payload: {
    pallet_number: string;
    barcode: string;
    item_name: string;
    quantity: number;
    location_code: string;
  }): Promise<{ message: string }> {
    return request<{ message: string }>("/api/warehouse/load/", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  unloadPallet(location_code: string): Promise<{ message: string }> {
    return request<{ message: string }>("/api/warehouse/unload/", {
      method: "POST",
      body: JSON.stringify({ location_code }),
    });
  },

  getShuttle(): Promise<Shuttle> {
    return request<Shuttle>("/api/shuttle/");
  },

  getAuditorDashboard(): Promise<AuditorDashboardResponse> {
    return request<AuditorDashboardResponse>("/api/auditor/dashboard/");
  },

  listUsers(): Promise<User[]> {
    return request<User[]>("/api/users/");
  },

  createUser(payload: {
    username: string;
    email: string;
    password: string;
    role: UserRole;
    is_active: boolean;
  }): Promise<User> {
    return request<User>("/api/users/", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updateUser(
    id: number,
    payload: Partial<{
      email: string;
      password: string;
      role: UserRole;
      is_active: boolean;
    }>
  ): Promise<User> {
    return request<User>(`/api/users/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  deleteUser(id: number): Promise<void> {
    return request<void>(`/api/users/${id}/`, {
      method: "DELETE",
    });
  },
};
