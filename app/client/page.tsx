"use client";

import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useAsync } from "@/lib/hooks";
import { AGREEMENT_STATUS, fmtDate, fmtDaysLeft, fmtHours, lookup } from "@/lib/format";
import type { Agreement, HoursSummary, Paged, Profile, ServiceRequest } from "@/lib/types";
import { Badge, Empty, HoursDial, Load, Notice, PageHeader, Panel, Stat } from "@/components/ui";

export default function ClientHome() {
  const { user } = useAuth();
  const hours = useAsync(() => api.get<HoursSummary>("/hours/me"), []);
  const profile = useAsync(() => api.get<Profile>("/users/me"), []);
  const incoming = useAsync(() => api.get<Paged<ServiceRequest>>("/requests/received", { status: "PENDING", limit: 5 }), []);
  const offers = useAsync(() => api.get<Paged<ServiceRequest>>("/requests/sent", { status: "OFFERED", limit: 5 }), []);
  const active = useAsync(() => api.get<Paged<Agreement>>("/agreements", { limit: 50 }), []);

  const toConfirm = active.data?.items.filter((a) => a.status === "DELIVERED" && a.studentId === user?.id) ?? [];
  const toDeliver = active.data?.items.filter((a) => a.status === "ACTIVE" && a.providerId === user?.id) ?? [];
  const running = active.data?.items.filter((a) => a.status === "ACTIVE" || a.status === "DELIVERED") ?? [];

  return (
    <>
      <PageHeader title={`أهلاً ${user?.name ?? ""}`} sub="ملخص رصيدك وما ينتظر ردّك اليوم." />

      {profile.data && !profile.data.profileComplete ? (
        <Notice tone="warn">
          <span>ملفك غير مكتمل، ولا يمكنك إرسال طلبات قبل إكماله. راجع بياناتك ومهاراتك.</span>
          <Link className="btn ghost sm" href="/client/profile">
            أكمل ملفك
          </Link>
        </Notice>
      ) : null}

      <div className="split">
        <Panel>
          <Load state={hours}>
            {(h) => (
              <div className="hero-balance">
                <HoursDial total={h.total} reserved={h.reserved} available={h.available} />
                <div className="stack">
                  <h2>رصيد الساعات</h2>
                  <div className="legend">
                    <span>المتاح: {fmtHours(h.available)}</span>
                    <span className="res">المحجوز لاتفاقيات: {fmtHours(h.reserved)}</span>
                    <span className="tot">الإجمالي: {fmtHours(h.total)}</span>
                  </div>
                  <div className="row-flex">
                    <Link className="btn amber sm" href="/client/wallet">
                      شراء ساعات
                    </Link>
                    <Link className="btn ghost sm" href="/client/discover">
                      اكتشف مقدّمين
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </Load>
        </Panel>
        <div className="stack">
          <Stat label="طلبات واردة تنتظر ردّك" value={<span className="num">{incoming.data?.meta.total ?? "…"}</span>} tone={incoming.data?.meta.total ? "warn" : undefined} />
          <Stat label="عروض وصلتك وتنتظر قرارك" value={<span className="num">{offers.data?.meta.total ?? "…"}</span>} tone={offers.data?.meta.total ? "warn" : undefined} />
          <Stat label="اتفاقيات جارية" value={<span className="num">{running.length}</span>} />
        </div>
      </div>

      {toConfirm.length > 0 || toDeliver.length > 0 ? (
        <Panel title="يحتاج إجراءً منك" flush>
          <ul className="list">
            {toConfirm.map((a) => (
              <li key={`c${a.id}`}>
                <div className="main-col">
                  <Link className="title" href={`/client/agreements/${a.id}`}>
                    {a.request.description}
                  </Link>
                  <span className="meta">
                    <span>{a.provider.name} سلّم العمل — أكّد الاستلام أو اعترض</span>
                    <span>تأكيد تلقائي: {fmtDaysLeft(a.autoConfirmAt)}</span>
                  </span>
                </div>
                <Badge tone="warn">بانتظار تأكيدك</Badge>
              </li>
            ))}
            {toDeliver.map((a) => (
              <li key={`d${a.id}`}>
                <div className="main-col">
                  <Link className="title" href={`/client/agreements/${a.id}`}>
                    {a.request.description}
                  </Link>
                  <span className="meta">
                    <span>للطالب {a.student.name}</span>
                    <span>موعد التسليم: {fmtDate(a.deliveryDate)}</span>
                  </span>
                </div>
                <Badge tone="info">بانتظار تسليمك</Badge>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      <Panel title="طلبات واردة" flush actions={<Link href="/client/requests?tab=received">عرض الكل</Link>}>
        <Load state={incoming}>
          {(d) =>
            d.items.length === 0 ? (
              <Empty title="لا توجد طلبات جديدة">عندما يطلب أحدهم خدمة من مهاراتك ستظهر هنا.</Empty>
            ) : (
              <ul className="list">
                {d.items.map((r) => (
                  <li key={r.id}>
                    <div className="main-col">
                      <Link className="title" href={`/client/requests/${r.id}`}>
                        {r.description}
                      </Link>
                      <span className="meta">
                        <span>من {r.student.name}</span>
                        <span>{r.skill.category.name}</span>
                        <span>{fmtDaysLeft(r.expiresAt)}</span>
                      </span>
                    </div>
                    <Link className="btn primary sm" href={`/client/requests/${r.id}`}>
                      رد على الطلب
                    </Link>
                  </li>
                ))}
              </ul>
            )
          }
        </Load>
      </Panel>

      {running.length > 0 ? (
        <Panel title="اتفاقياتي الجارية" flush actions={<Link href="/client/agreements">عرض الكل</Link>}>
          <ul className="list">
            {running.slice(0, 5).map((a) => {
              const mine = a.studentId === user?.id;
              return (
                <li key={a.id}>
                  <div className="main-col">
                    <Link className="title" href={`/client/agreements/${a.id}`}>
                      {a.request.description}
                    </Link>
                    <span className="meta">
                      <span>{mine ? `مع ${a.provider.name}` : `للطالب ${a.student.name}`}</span>
                      <span>{fmtHours(a.hours)}</span>
                      <span>التسليم: {fmtDate(a.deliveryDate)}</span>
                    </span>
                  </div>
                  <Badge tone={lookup(AGREEMENT_STATUS, a.status).tone}>{lookup(AGREEMENT_STATUS, a.status).label}</Badge>
                </li>
              );
            })}
          </ul>
        </Panel>
      ) : null}
    </>
  );
}
