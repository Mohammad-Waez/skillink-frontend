"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useAsync } from "@/lib/hooks";
import { AGREEMENT_STATUS, fmtDate, fmtHours, lookup } from "@/lib/format";
import type { Agreement, AgreementStatus, Paged } from "@/lib/types";
import { Avatar, Badge, Empty, Field, Load, PageHeader, Pagination, Panel } from "@/components/ui";

export default function AgreementsPage() {
  const { user } = useAuth();
  const [status, setStatus] = useState<"" | AgreementStatus>("");
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [status]);

  const list = useAsync(() => api.get<Paged<Agreement>>("/agreements", { page, limit: 10, status }), [status, page]);

  return (
    <>
      <PageHeader title="الاتفاقيات" sub="كل اتفاقية تجمع طلباً وعرضاً مقبولاً وساعات محجوزة." />
      <div className="filters">
        <Field label="الحالة">
          {(id) => (
            <select id={id} className="select" value={status} onChange={(e) => setStatus(e.target.value as "" | AgreementStatus)}>
              <option value="">كل الحالات</option>
              {(Object.keys(AGREEMENT_STATUS) as AgreementStatus[]).map((s) => (
                <option key={s} value={s}>
                  {AGREEMENT_STATUS[s].label}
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
              <Empty title="لا توجد اتفاقيات">تُنشأ الاتفاقية عندما يقبل الطالب عرض المقدّم.</Empty>
            ) : (
              <>
                <ul className="list">
                  {d.items.map((a) => {
                    const mine = a.studentId === user?.id;
                    const other = mine ? a.provider : a.student;
                    const st = lookup(AGREEMENT_STATUS, a.status);
                    return (
                      <li key={a.id}>
                        <Avatar name={other.name} src={other.avatarUrl} size={40} />
                        <div className="main-col">
                          <Link className="title" href={`/client/agreements/${a.id}`}>
                            {a.request.description}
                          </Link>
                          <span className="meta">
                            <span>
                              {mine ? "أنت الطالب · المقدّم" : "أنت المقدّم · الطالب"} {other.name}
                            </span>
                            <span>{fmtHours(a.hours)}</span>
                            <span>التسليم: {fmtDate(a.deliveryDate)}</span>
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
