"use client";

import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { assetUrl, initials, type Tone } from "@/lib/format";
import type { Meta } from "@/lib/types";

/* ---------- أزرار ---------- */
type Variant = "primary" | "amber" | "ghost" | "danger";
interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  small?: boolean;
  busy?: boolean;
}
export function Button({ variant = "primary", small, busy, className = "", children, disabled, ...rest }: BtnProps) {
  return (
    <button
      {...rest}
      type={rest.type ?? "button"}
      disabled={disabled || busy}
      className={`btn ${variant} ${small ? "sm" : ""} ${className}`}
    >
      {busy ? <span className="spinner sm" aria-hidden /> : null}
      {children}
    </button>
  );
}

/* ---------- حقول ---------- */
export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children(id)}
      {hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}

/* ---------- شارات وحالات ---------- */
export function Badge({ tone = "mute", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`badge ${tone}`}>{children}</span>;
}

export function Spinner({ label = "جارٍ التحميل" }: { label?: string }) {
  return (
    <div className="center-pad" role="status">
      <span className="spinner" aria-hidden />
      <span className="sr">{label}</span>
    </div>
  );
}

export function ErrorNote({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="note danger" role="alert">
      <span>{message}</span>
      {onRetry ? (
        <Button variant="ghost" small onClick={onRetry}>
          إعادة المحاولة
        </Button>
      ) : null}
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warn" | "danger" | "ok"; children: ReactNode }) {
  return <div className={`note ${tone}`}>{children}</div>;
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <strong>{title}</strong>
      {children ? <p>{children}</p> : null}
    </div>
  );
}

/** يعرض حالة التحميل/الخطأ أو المحتوى */
export function Load<T>({
  state,
  children,
}: {
  state: { data: T | undefined; error?: string; loading: boolean; reload: () => void };
  children: (data: T) => ReactNode;
}) {
  if (state.data === undefined) {
    if (state.error) return <ErrorNote message={state.error} onRetry={state.reload} />;
    return <Spinner />;
  }
  return (
    <>
      {state.error ? <ErrorNote message={state.error} onRetry={state.reload} /> : null}
      <div className={state.loading ? "dim" : undefined}>{children(state.data)}</div>
    </>
  );
}

/* ---------- صفحة ---------- */
export function PageHeader({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return (
    <header className="page-head">
      <div>
        <h1>{title}</h1>
        {sub ? <p className="sub">{sub}</p> : null}
      </div>
      {actions ? <div className="actions">{actions}</div> : null}
    </header>
  );
}

export function Panel({
  title,
  actions,
  children,
  flush,
}: {
  title?: string;
  actions?: ReactNode;
  children: ReactNode;
  flush?: boolean;
}) {
  return (
    <section className={`panel ${flush ? "flush" : ""}`}>
      {title || actions ? (
        <div className="panel-head">
          {title ? <h2>{title}</h2> : <span />}
          {actions}
        </div>
      ) : null}
      {children}
    </section>
  );
}

/* ---------- تبويبات / فلتر ---------- */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  label: string;
}) {
  return (
    <div className="seg" role="tablist" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          className={value === o.value ? "on" : ""}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------- ترقيم ---------- */
export function Pagination({ meta, onPage }: { meta: Meta; onPage: (p: number) => void }) {
  if (meta.totalPages <= 1) return null;
  return (
    <nav className="pager" aria-label="التنقل بين الصفحات">
      <Button variant="ghost" small disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)}>
        السابق
      </Button>
      <span>
        {meta.page} من {meta.totalPages}
      </span>
      <Button variant="ghost" small disabled={meta.page >= meta.totalPages} onClick={() => onPage(meta.page + 1)}>
        التالي
      </Button>
    </nav>
  );
}

/* ---------- نافذة ---------- */
export function Modal({
  open,
  title,
  onClose,
  children,
  footer,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  // يعتمد على open فقط، حتى لا يُعاد التركيز عند كل إعادة رسم للأب (مثلاً أثناء الكتابة)
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    const first =
      ref.current?.querySelector<HTMLElement>(".modal-body input, .modal-body textarea, .modal-body select") ??
      ref.current?.querySelector<HTMLElement>(".modal-foot button, .modal-head button");
    first?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      prev?.focus();
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={ref}>
        <div className="modal-head">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="إغلاق">
            ×
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer ? <div className="modal-foot">{footer}</div> : null}
      </div>
    </div>
  );
}

/* ---------- صورة ونجوم ---------- */
export function Avatar({ name, src, size = 40 }: { name: string; src?: string | null; size?: number }) {
  const url = assetUrl(src);
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="avatar" src={url} alt="" width={size} height={size} style={{ width: size, height: size }} />
  ) : (
    <span className="avatar ph" style={{ width: size, height: size, fontSize: size * 0.42 }} aria-hidden>
      {initials(name)}
    </span>
  );
}

export function Stars({ value, count }: { value: number | null; count?: number }) {
  if (value === null || value === undefined) return <span className="muted">بلا تقييم بعد</span>;
  const full = Math.round(value);
  return (
    <span className="stars" title={`${value} من 5`}>
      <span aria-hidden>{"★".repeat(full)}{"☆".repeat(5 - full)}</span>
      <span className="sr">{value} من 5</span>
      <span className="muted"> {value.toFixed(1)}{count !== undefined ? ` (${count})` : ""}</span>
    </span>
  );
}

export function StarsInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="stars-input" role="radiogroup" aria-label="التقييم">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} من 5`}
          className={n <= value ? "on" : ""}
          onClick={() => onChange(n)}
        >
          ★
        </button>
      ))}
    </div>
  );
}

/* ---------- أرقام ---------- */
export function Stat({ label, value, tone }: { label: string; value: ReactNode; tone?: Tone }) {
  return (
    <div className={`stat ${tone ?? ""}`}>
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
    </div>
  );
}

export function KV({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="kv">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/* ---------- حلقة الساعات: العنصر المميز في التصميم ---------- */
export function HoursDial({ total, reserved, available }: { total: number; reserved: number; available: number }) {
  const R = 54;
  const C = 2 * Math.PI * R;
  const base = Math.max(total, 1);
  const availLen = (available / base) * C;
  const resLen = (reserved / base) * C;
  return (
    <figure className="dial">
      <svg viewBox="0 0 140 140" role="img" aria-label={`المتاح ${available} من ${total} ساعة، المحجوز ${reserved}`}>
        <circle cx="70" cy="70" r={R} className="dial-track" />
        {total > 0 ? (
          <>
            <circle
              cx="70"
              cy="70"
              r={R}
              className="dial-avail"
              strokeDasharray={`${availLen} ${C - availLen}`}
              transform="rotate(-90 70 70)"
            />
            <circle
              cx="70"
              cy="70"
              r={R}
              className="dial-res"
              strokeDasharray={`${resLen} ${C - resLen}`}
              strokeDashoffset={-availLen}
              transform="rotate(-90 70 70)"
            />
          </>
        ) : null}
        {Array.from({ length: 12 }).map((_, i) => {
          const a = (i / 12) * Math.PI * 2;
          const x1 = 70 + Math.sin(a) * 44;
          const y1 = 70 - Math.cos(a) * 44;
          const x2 = 70 + Math.sin(a) * (i % 3 === 0 ? 38 : 41);
          const y2 = 70 - Math.cos(a) * (i % 3 === 0 ? 38 : 41);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className="dial-tick" />;
        })}
      </svg>
      <figcaption>
        <strong>{available}</strong>
        <span>ساعة متاحة</span>
      </figcaption>
    </figure>
  );
}
