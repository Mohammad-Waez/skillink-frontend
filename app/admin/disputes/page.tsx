"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAsync } from "@/lib/hooks";
import { DISPUTE_STATUS, fmtDate, fmtHours, lookup } from "@/lib/format";
import type { Dispute, DisputeStatus, Paged } from "@/lib/types";
import { Badge, Empty, Load, PageHeader, Pagination, Panel, Segmented } from "@/components/ui";

export default function AdminDisputes() {
  const [status, setStatus] = useState<"" | DisputeStatus>("OPEN");
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [status]);
  const list = useAsync(() => api.get<Paged<Dispute>>("/admin/disputes", { page, limit: 10, status }), [status, page]);

  return (
    <>
      <PageHeader title="النزاعات" sub="الأقدم أولاً. المفتوحة هي التي ردّ عليها المقدّم وجاهزة لقرارك." />
      <Segmented
        label="حالة النزاعات"
        value={status}
        onChange={setStatus}
        options={[
          { value: "OPEN", label: "بانتظار قراري" },
          { value: "AWAITING_PROVIDER", label: "بانتظار المقدّم" },
          { value: "RESOLVED", label: "محسومة" },
          { value: "", label: "الكل" },
        ]}
      />
      <Panel flush>
        <Load state={list}>
          {(d) =>
            d.items.length === 0 ? (
              <Empty title="لا توجد نزاعات في هذه الحالة" />
            ) : (
              <>
                <ul className="list">
                  {d.items.map((x) => {
                    const st = lookup(DISPUTE_STATUS, x.status);
                    return (
                      <li key={x.id}>
                        <div className="main-col">
                          <Link className="title" href={`/admin/disputes/${x.id}`}>
                            {x.agreement.request.description}
                          </Link>
                          <span className="meta">
                            <span>
                              {x.agreement.student.name} ↔ {x.agreement.provider.name}
                            </span>
                            <span>{fmtHours(x.agreement.hours)}</span>
                            <span>فُتح {fmtDate(x.createdAt)}</span>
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
