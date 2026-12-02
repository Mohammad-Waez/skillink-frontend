"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAsync } from "@/lib/hooks";
import { DISPUTE_STATUS, fmtDate, fmtDaysLeft, lookup } from "@/lib/format";
import type { Dispute, DisputeStatus, Paged } from "@/lib/types";
import { Badge, Empty, Field, Load, PageHeader, Pagination, Panel } from "@/components/ui";

export default function DisputesPage() {
  const [status, setStatus] = useState<"" | DisputeStatus>("");
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [status]);
  const list = useAsync(() => api.get<Paged<Dispute>>("/disputes/mine", { page, limit: 10, status }), [status, page]);

  return (
    <>
      <PageHeader title="نزاعاتي" sub="الاعتراضات التي فتحتها أو التي فُتحت على خدماتك." />
      <div className="filters">
        <Field label="الحالة">
          {(id) => (
            <select id={id} className="select" value={status} onChange={(e) => setStatus(e.target.value as "" | DisputeStatus)}>
              <option value="">كل الحالات</option>
              {(Object.keys(DISPUTE_STATUS) as DisputeStatus[]).map((s) => (
                <option key={s} value={s}>
                  {DISPUTE_STATUS[s].label}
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
              <Empty title="لا توجد نزاعات" />
            ) : (
              <>
                <ul className="list">
                  {d.items.map((x) => {
                    const st = lookup(DISPUTE_STATUS, x.status);
                    return (
                      <li key={x.id}>
                        <div className="main-col">
                          <Link className="title" href={`/client/disputes/${x.id}`}>
                            {x.agreement.request.description}
                          </Link>
                          <span className="meta">
                            <span>
                              {x.agreement.student.name} ↔ {x.agreement.provider.name}
                            </span>
                            <span>فُتح {fmtDate(x.createdAt)}</span>
                            {x.status === "AWAITING_PROVIDER" ? <span>مهلة الرد: {fmtDaysLeft(x.replyDeadline)}</span> : null}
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
