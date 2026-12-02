/**
 * طبقة الاتصال بالـ API.
 * - الرد الموحد: { success, data } أو { success:false, statusCode, error, message }
 * - تجديد تلقائي لـ accessToken قبل انتهائه بـ 30 ثانية (مثل سكربت الـ Postman)
 * - إعادة محاولة واحدة بعد 401 ثم تسجيل خروج إن فشل التجديد
 * - الـ refresh token يدور (rotation) وجلسة واحدة لكل مستخدم، لذلك التجديد يتم بطلب واحد مشترك.
 */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "/api").replace(/\/$/, "");

export const LOGOUT_EVENT = "skillink:logout";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = "ApiError";
  }
}

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

const STORAGE_KEY = "skillink.tokens";

export const tokenStore = {
  get(): Tokens | null {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Tokens) : null;
    } catch {
      return null;
    }
  },
  set(t: Tokens) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(t));
  },
  clear() {
    window.localStorage.removeItem(STORAGE_KEY);
  },
};

function expiresSoon(token: string): boolean {
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(part));
    return payload.exp * 1000 - Date.now() < 30_000;
  } catch {
    return false;
  }
}

let refreshing: Promise<boolean> | null = null;

async function doRefresh(): Promise<boolean> {
  const t = tokenStore.get();
  if (!t) return false;
  try {
    const res = await fetch(`${API_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: t.refreshToken }),
    });
    if (!res.ok) return false;
    const json = await res.json();
    tokenStore.set(json.data as Tokens);
    return true;
  } catch {
    return false;
  }
}

function refreshTokens(): Promise<boolean> {
  if (!refreshing) {
    refreshing = doRefresh().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

function forceLogout() {
  tokenStore.clear();
  if (typeof window !== "undefined") window.dispatchEvent(new Event(LOGOUT_EVENT));
}

type QueryValue = string | number | boolean | null | undefined;
export type Query = Record<string, QueryValue>;

function buildQuery(q?: Query): string {
  if (!q) return "";
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) {
    if (v !== undefined && v !== null && v !== "") p.set(k, String(v));
  }
  const s = p.toString();
  return s ? `?${s}` : "";
}

function messageOf(json: unknown, status: number): string {
  const m = (json as { message?: unknown } | null)?.message;
  if (Array.isArray(m)) return m.join(" — ");
  if (typeof m === "string" && m) return m;
  return `تعذر إكمال الطلب (${status})`;
}

interface Options {
  method?: string;
  body?: unknown;
  form?: FormData;
  query?: Query;
  auth?: boolean;
}

async function request<T>(path: string, opts: Options = {}): Promise<T> {
  const { method = "GET", body, form, query, auth = true } = opts;

  if (auth) {
    const t = tokenStore.get();
    if (t && expiresSoon(t.accessToken)) await refreshTokens();
  }

  const send = () => {
    const headers: Record<string, string> = {};
    if (!form && body !== undefined) headers["Content-Type"] = "application/json";
    const t = auth ? tokenStore.get() : null;
    if (t) headers.Authorization = `Bearer ${t.accessToken}`;
    return fetch(`${API_URL}${path}${buildQuery(query)}`, {
      method,
      headers,
      body: form ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });
  };

  let res: Response;
  try {
    res = await send();
  } catch {
    throw new ApiError(0, "تعذر الاتصال بالخادم. تأكد أن الـ API يعمل ثم أعد المحاولة.");
  }

  if (res.status === 401 && auth && tokenStore.get()) {
    const ok = await refreshTokens();
    if (ok) {
      res = await send();
    } else {
      forceLogout();
      throw new ApiError(401, "انتهت الجلسة، سجّل الدخول من جديد.");
    }
  }

  let json: unknown = null;
  try {
    json = await res.json();
  } catch {
    /* ليس JSON */
  }

  const env = json as { success?: boolean; data?: T } | null;
  if (!res.ok || !env || env.success === false) {
    if (res.status === 401 && auth) forceLogout();
    throw new ApiError(res.status, messageOf(json, res.status));
  }
  return env.data as T;
}

export const api = {
  get: <T>(path: string, query?: Query) => request<T>(path, { query }),
  post: <T>(path: string, body?: unknown, auth = true) => request<T>(path, { method: "POST", body: body ?? {}, auth }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: "PATCH", body: body ?? {} }),
  del: <T>(path: string) => request<T>(path, { method: "DELETE" }),
  upload: <T>(path: string, form: FormData) => request<T>(path, { method: "POST", form }),
};

export function errorMessage(e: unknown): string {
  if (e instanceof Error) return e.message;
  return "حدث خطأ غير متوقع";
}
