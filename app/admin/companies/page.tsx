"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAction, useAsync } from "@/lib/hooks";
import { COMPANY_STATUS, fmtDate, lookup } from "@/lib/format";
import type { AdminCompany, CompanyStatus, Paged } from "@/lib/types";
import { Badge, Button, Empty, Load, PageHeader, Pagination, Panel, Segmented } from "@/components/ui";

export default function AdminCompanies() {
  const [status, setStatus] = useState<"" | CompanyStatus>("PENDING");
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [status]);
  const { busy, run } = useAction();
  const list = useAsync(() => api.get<Paged<AdminCompany>>("/admin/companies", { page, limit: 10, status }), [status, page]);

  async function decide(c: AdminCompany, action: "approve" | "reject") {
    const r = await run(() => api.post(`/admin/companies/${c.id}/${action}`), action === "approve" ? `تم اعتماد ${c.name}` : `تم رفض ${c.name}`);
    if (r) list.reload();
  }

  return (
    <>
      <PageHeader title="الشركات" sub="الشركة المسجّلة لا تستطيع الدخول قبل موافقتك." />
      <Segmented
        label="حالة الشركات"
        value={status}
        onChange={setStatus}
        options={[
          { value: "PENDING", label: "قيد المراجعة" },
          { value: "APPROVED", label: "معتمدة" },
          { value: "REJECTED", label: "مرفوضة" },
          { value: "", label: "الكل" },
        ]}
      />
      <Panel flush>
        <Load state={list}>
          {(d) =>
            d.items.length === 0 ? (
              <Empty title="لا توجد شركات في هذه الحالة" />
            ) : (
              <>
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>الشركة</th>
                        <th>المالك</th>
                        <th>الموظفون</th>
                        <th>الحالة</th>
                        <th>سُجّلت</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {d.items.map((c) => {
                        const st = lookup(COMPANY_STATUS, c.status);
                        return (
                          <tr key={c.id}>
                            <td>{c.name}</td>
                            <td>
                              <div>{c.owner.name}</div>
                              <div className="muted ltr">{c.owner.email}</div>
                              <div className="muted ltr">{c.owner.phone}</div>
                            </td>
                            <td className="num">{c._count.employees}</td>
                            <td>
                              <Badge tone={st.tone}>{st.label}</Badge>
                            </td>
                            <td>{fmtDate(c.createdAt)}</td>
                            <td>
                              {c.status === "PENDING" ? (
                                <div className="row-flex">
                                  <Button small disabled={busy} onClick={() => decide(c, "approve")}>
                                    اعتماد
                                  </Button>
                                  <Button small variant="ghost" disabled={busy} onClick={() => decide(c, "reject")}>
                                    رفض
                                  </Button>
                                </div>
                              ) : null}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <Pagination meta={d.meta} onPage={setPage} />
              </>
            )
          }
        </Load>
      </Panel>
    </>
  );
}
