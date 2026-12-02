"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { useAsync } from "@/lib/hooks";
import { fmtDate, fmtDaysLeft, fmtHours, lookup, REQUEST_STATUS } from "@/lib/format";
import type { Paged, RequestStatus, ServiceRequest } from "@/lib/types";
import { Avatar, Badge, Empty, Field, Load, PageHeader, Pagination, Panel, Segmented } from "@/components/ui";

type Tab = "received" | "sent";

function RequestsList() {
  const router = useRouter();
  const params = useSearchParams();
  const tab: Tab = params.get("tab") === "sent" ? "sent" : "received";
  const [status, setStatus] = useState<"" | RequestStatus>("");
  const [page, setPage] = useState(1);

  useEffect(() => setPage(1), [tab, status]);

  const list = useAsync(() => api.get<Paged<ServiceRequest>>(`/requests/${tab}`, { page, limit: 10, status }), [tab, status, page]);

  return (
    <>
      <PageHeader title="الطلبات" sub="الواردة هي طلبات الآخرين لمهاراتك، والمرسلة هي طلباتك لهم." />
      <div className="filters">
        <Segmented
          label="نوع الطلبات"
          value={tab}
          onChange={(t) => router.replace(`/client/requests?tab=${t}`)}
          options={[
            { value: "received", label: "واردة إليّ" },
            { value: "sent", label: "أرسلتها" },
          ]}
        />
        <Field label="الحالة">
          {(id) => (
            <select id={id} className="select" value={status} onChange={(e) => setStatus(e.target.value as "" | RequestStatus)}>
              <option value="">كل الحالات</option>
              {(["PENDING", "OFFERED", "REJECTED", "CANCELLED"] as RequestStatus[]).map((s) => (
                <option key={s} value={s}>
                  {REQUEST_STATUS[s].label}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>

      <Panel flush>
        <Load state={list}>
          {(d) =>
            d.items.length === 0 ? (
              <Empty title="لا توجد طلبات">
                {tab === "sent" ? (
                  <>
                    ابدأ من <Link href="/client/discover">اكتشف مقدّمين</Link>.
                  </>
                ) : (
                  "عندما يطلب أحد خدمة من مهاراتك ستظهر هنا."
                )}
              </Empty>
            ) : (
              <>
                <ul className="list">
                  {d.items.map((r) => {
                    const other = tab === "sent" ? r.provider : r.student;
                    const st = lookup(REQUEST_STATUS, r.status);
                    return (
                      <li key={r.id}>
                        <Avatar name={other.name} src={other.avatarUrl} size={40} />
                        <div className="main-col">
                          <Link className="title" href={`/client/requests/${r.id}`}>
                            {r.description}
                          </Link>
                          <span className="meta">
                            <span>
                              {tab === "sent" ? "إلى" : "من"} {other.name}
                            </span>
                            <span>{r.skill.category.name}</span>
                            {r.status === "OFFERED" && r.offerHours ? <span>العرض: {fmtHours(r.offerHours)}</span> : null}
                            <span>{r.status === "PENDING" || r.status === "OFFERED" ? fmtDaysLeft(r.expiresAt) : fmtDate(r.updatedAt)}</span>
                          </span>
                        </div>
                        <Badge tone={st.tone}>{st.label}</Badge>
                      </li>
                    );
                  })}
                </ul>
                <Pagination meta={d.meta} onPage={setPage} />
              </>
            )
          }
        </Load>
      </Panel>
    </>
  );
}

export default function RequestsPage() {
  return (
    <Suspense>
      <RequestsList />
    </Suspense>
  );
}
