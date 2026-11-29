const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";

export type Role = "ADMIN" | "BUYER";

export interface SessionUser {
  id: number;
  name: string;
  email: string;
  role: Role;
  phoneNumber?: string | null;
}

interface SessionPayload {
  token: string;
  refreshToken?: string;
  user: SessionUser;
}

const KEY = { token: "ecf_token", refresh: "ecf_refresh", user: "ecf_user" };

export const session = {
  get token(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(KEY.token) || localStorage.getItem("admin_token");
  },
  get refreshToken(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(KEY.refresh);
  },
  get user(): SessionUser | null {
    if (typeof window === "undefined") return null;
    try {
      const raw = localStorage.getItem(KEY.user) || localStorage.getItem("admin_data");
      return JSON.parse(raw ?? "null");
    } catch {
      return null;
    }
  },
  save(data: SessionPayload) {
    localStorage.setItem(KEY.token, data.token);
    localStorage.setItem("admin_token", data.token);
    if (data.refreshToken) {
      localStorage.setItem(KEY.refresh, data.refreshToken);
    }
    localStorage.setItem(KEY.user, JSON.stringify(data.user));
    localStorage.setItem("admin_data", JSON.stringify(data.user));
  },
  clear() {
    Object.values(KEY).forEach((k) => localStorage.removeItem(k));
    localStorage.removeItem("admin_token");
    localStorage.removeItem("admin_data");
    if (typeof window !== "undefined") {
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith("ecupfish_")) {
          localStorage.removeItem(k);
        }
      });
    }
  },
};

export class ApiError extends Error {
  status: number;
  errors?: { field: string; message: string }[];

  constructor(
    status: number,
    message: string,
    errors?: { field: string; message: string }[]
  ) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

let refreshing: Promise<boolean> | null = null;

async function doRefresh(): Promise<boolean> {
  const rt = session.refreshToken;
  if (!rt) return false;
  try {
    const res = await fetch(`${BASE}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: rt }),
    });
    if (!res.ok) {
      session.clear();
      return false;
    }
    session.save(await res.json());
    return true;
  } catch {
    return false;
  }
}

function refreshOnce(): Promise<boolean> {
  if (!refreshing) {
    refreshing = doRefresh().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

async function send(path: string, init: RequestInit, retry: boolean): Promise<Response> {
  const headers = new Headers(init.headers);
  if (!(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  const token = session.token;
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${BASE}${path}`, { ...init, headers });
  if (res.status === 401 && retry && session.refreshToken && (await refreshOnce())) {
    return send(path, init, false);
  }
  return res;
}

export async function api<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await send(path, init, true);
  } catch {
    throw new ApiError(0, "Tidak dapat terhubung ke server. Periksa koneksi Anda.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, data.message ?? "Terjadi kesalahan.", data.errors);
  }
  return data as T;
}

export const jsonBody = (nilai: unknown) => JSON.stringify(nilai);

export const fileUrl = (path: string) =>
  path.startsWith("http") ? path : `${BASE}${path}`;

export interface SellerPaymentItem {
  id: number;
  orderId: number;
  midtransOrderId: string;
  grossAmount: number;
  paymentType: string | null;
  transactionStatus: string;
  status: "PENDING" | "PAID" | "FAILED" | "EXPIRED" | "CANCELLED";
  snapToken: string | null;
  redirectUrl: string | null;
  paidAt: string | null;
  createdAt: string;
  order: {
    id: number;
    orderCode: string;
    status: string;
    grandTotal: number;
    recipientName: string;
    recipientPhone: string;
    shippingAddress: string;
    buyer: {
      id: number;
      name: string;
      email: string;
    };
    items?: Array<{
      id: number;
      productName: string;
      gradeLabel: string;
      quantity: number;
      unitPrice: number;
      product?: {
        id: number;
        name: string;
      };
    }>;
  };
}

export interface SellerPaymentsSummary {
  totalPaid: number;
  countPaid: number;
  countPending: number;
  countFailedExpired: number;
}

export async function getSellerPayments(params?: {
  status?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}) {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.from) query.set("from", params.from);
  if (params?.to) query.set("to", params.to);
  if (params?.page) query.set("page", String(params.page));
  if (params?.limit) query.set("limit", String(params.limit));

  const qs = query.toString();
  return api<{
    data: SellerPaymentItem[];
    meta: { total: number; page: number; limit: number; totalPages: number };
  }>(`/api/seller/payments${qs ? `?${qs}` : ""}`);
}

export async function getSellerPaymentsSummary() {
  return api<{ data: SellerPaymentsSummary }>("/api/seller/payments/summary");
}

export type LoginEvent = "LOGIN_SUCCESS" | "LOGIN_FAILED" | "LOGOUT";

export interface LoginActivityItem {
  id: number;
  userId: number | null;
  emailAttempted: string;
  role: Role | null;
  event: LoginEvent;
  ip: string | null;
  userAgent: string | null;
  reason: string | null;
  createdAt: string;
  user?: {
    id: number;
    name: string;
    username?: string | null;
    email: string;
    role: Role;
  } | null;
}

export interface LoginActivitiesSummary {
  total: number;
  successCount: number;
  failedCount: number;
  logoutCount: number;
  buyerSuccessCount: number;
  todayCount: number;
}

export async function getLoginActivities(params?: {
  event?: string;
  role?: string;
  q?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}) {
  const query = new URLSearchParams();
  if (params?.event) query.set("event", params.event);
  if (params?.role) query.set("role", params.role);
  if (params?.q) query.set("q", params.q);
  if (params?.from) query.set("from", params.from);
  if (params?.to) query.set("to", params.to);
  if (params?.page) query.set("page", String(params.page));
  if (params?.limit) query.set("limit", String(params.limit));

  const qs = query.toString();
  return api<{
    data: LoginActivityItem[];
    meta: { total: number; page: number; limit: number; totalPages: number };
  }>(`/api/admin/login-activities${qs ? `?${qs}` : ""}`);
}

export async function getLoginActivitiesSummary(params?: {
  from?: string;
  to?: string;
  role?: string;
}) {
  const query = new URLSearchParams();
  if (params?.from) query.set("from", params.from);
  if (params?.to) query.set("to", params.to);
  if (params?.role) query.set("role", params.role);

  const qs = query.toString();
  return api<{ data: LoginActivitiesSummary }>(
    `/api/admin/login-activities/summary${qs ? `?${qs}` : ""}`
  );
}
