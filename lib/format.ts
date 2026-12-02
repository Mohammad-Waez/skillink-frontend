import type {
  AgreementStatus,
  CompanyStatus,
  DisputeDecision,
  DisputeStatus,
  HourTxType,
  PaymentType,
  RequestStatus,
  Role,
  SessionType,
} from "./types";

const LOCALE = "ar-EG-u-nu-latn-ca-gregory";

export function fmtDate(iso?: string | null): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
}

export function fmtDateTime(iso?: string | null): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat(LOCALE, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

/** عدد الأيام المتبقية (سالب إذا انتهى الموعد) */
export function daysLeft(iso?: string | null): number | null {
  if (!iso) return null;
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);
}

export function fmtDaysLeft(iso?: string | null): string {
  const d = daysLeft(iso);
  if (d === null) return "—";
  if (d < 0) return "انتهى الموعد";
  if (d === 0) return "ينتهي اليوم";
  if (d === 1) return "يتبقى يوم";
  if (d === 2) return "يتبقى يومان";
  if (d <= 10) return `يتبقى ${d} أيام`;
  return `يتبقى ${d} يوماً`;
}

export function fmtHours(n: number): string {
  if (n === 1) return "ساعة";
  if (n === 2) return "ساعتان";
  if (n >= 3 && n <= 10) return `${n} ساعات`;
  return `${n} ساعة`;
}

export function fmtMoney(v: string | number): string {
  return `${v} ر.س`;
}

export type Tone = "ok" | "warn" | "danger" | "info" | "mute";

export const REQUEST_STATUS: Record<RequestStatus, { label: string; tone: Tone }> = {
  PENDING: { label: "بانتظار رد المقدّم", tone: "warn" },
  OFFERED: { label: "عرض مقدَّم", tone: "info" },
  ACCEPTED: { label: "تم القبول", tone: "ok" },
  REJECTED: { label: "مرفوض", tone: "danger" },
  CANCELLED: { label: "ملغي", tone: "mute" },
  EXPIRED: { label: "منتهي", tone: "mute" },
};

export const AGREEMENT_STATUS: Record<AgreementStatus, { label: string; tone: Tone }> = {
  ACTIVE: { label: "قيد التنفيذ", tone: "info" },
  DELIVERED: { label: "بانتظار تأكيد الاستلام", tone: "warn" },
  COMPLETED: { label: "مكتملة", tone: "ok" },
  CANCELLED: { label: "ملغاة", tone: "mute" },
  DISPUTED: { label: "قيد النزاع", tone: "danger" },
};

export const DISPUTE_STATUS: Record<DisputeStatus, { label: string; tone: Tone }> = {
  AWAITING_PROVIDER: { label: "بانتظار رد المقدّم", tone: "warn" },
  OPEN: { label: "بانتظار قرار الإدارة", tone: "info" },
  RESOLVED: { label: "تم الحسم", tone: "ok" },
};

export const DECISION_LABEL: Record<DisputeDecision, string> = {
  SPLIT: "تقسيم الساعات",
  FOR_PROVIDER: "لصالح المقدّم",
  FOR_STUDENT: "لصالح الطالب",
};

export const COMPANY_STATUS: Record<CompanyStatus, { label: string; tone: Tone }> = {
  PENDING: { label: "قيد المراجعة", tone: "warn" },
  APPROVED: { label: "معتمدة", tone: "ok" },
  REJECTED: { label: "مرفوضة", tone: "danger" },
};

export const SESSION_LABEL: Record<SessionType, string> = {
  ONLINE: "عن بُعد",
  IN_PERSON: "حضوري",
  BOTH: "عن بُعد أو حضوري",
};

export const HOUR_TX_LABEL: Record<HourTxType, string> = {
  GIFT: "هدية",
  PURCHASE: "شراء",
  RESERVE: "حجز لاتفاقية",
  TRANSFER: "تحويل",
  REFUND: "استرجاع",
  MONTHLY_GRANT: "منحة شهرية",
};

export const PAYMENT_LABEL: Record<PaymentType, string> = {
  HOURS: "شراء ساعات",
  SUBSCRIPTION: "عضوية مميزة",
  COMPANY_PACKAGE: "باقة شركة",
};

export const ROLE_LABEL: Record<Role, string> = {
  USER: "عميل",
  COMPANY: "شركة",
  ADMIN: "أدمن",
};

export const SETTING_LABEL: Record<string, string> = {
  HOUR_PRICE: "سعر الساعة",
  PREMIUM_PRICE: "سعر العضوية المميزة",
  PREMIUM_DAYS: "مدة العضوية (أيام)",
  WELCOME_GIFT_HOURS: "ساعات هدية الترحيب",
  COMPANY_PACKAGE_PRICE: "سعر باقة الشركة",
  COMPANY_MAX_EMPLOYEES: "الحد الأقصى لموظفي الشركة",
  COMPANY_MONTHLY_HOURS: "ساعات الموظف الشهرية",
  REQUEST_EXPIRY_DAYS: "مدة صلاحية الطلب (أيام)",
  AUTO_CONFIRM_DAYS: "مهلة التأكيد التلقائي (أيام)",
  DISPUTE_REPLY_DAYS: "مهلة رد المقدّم على النزاع (أيام)",
};

export function lookup<T extends { label: string; tone: Tone }>(map: Record<string, T>, key: string): T {
  return map[key] ?? ({ label: key, tone: "mute" } as T);
}

export function homeFor(role: Role): string {
  return role === "ADMIN" ? "/admin" : role === "COMPANY" ? "/company" : "/client";
}

export function initials(name: string): string {
  return name.trim().slice(0, 1).toUpperCase();
}

export function assetUrl(path?: string | null): string | null {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  return path; // يمر عبر الـ rewrite /uploads → الخادم
}
