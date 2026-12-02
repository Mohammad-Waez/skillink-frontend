"use client";

import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useAction, useAsync } from "@/lib/hooks";
import { COMPANY_STATUS, fmtDate, fmtDaysLeft, fmtHours, fmtMoney, lookup } from "@/lib/format";
import type { MyCompany } from "@/lib/types";
import { Badge, Button, KV, Load, Modal, Notice, PageHeader, Panel, Stat } from "@/components/ui";

export default function CompanyHome() {
  const { user } = useAuth();
  const state = useAsync(() => api.get<MyCompany>("/companies/me"), []);
  const { busy, run } = useAction();
  const [payOpen, setPayOpen] = useState(false);

  async function pay() {
    const r = await run(
      () => api.post<{ employeesGranted: number }>("/companies/me/package/pay"),
      "تم دفع الباقة",
    );
    if (r) {
      setPayOpen(false);
      state.reload();
    }
  }

  return (
    <>
      <PageHeader title={user?.name ?? "شركتي"} sub="إدارة باقة الشركة وموظفيها." />
      <Load state={state}>
        {(c) => {
          const st = lookup(COMPANY_STATUS, c.status);
          return (
            <>
              {c.status !== "APPROVED" ? <Notice tone="warn">حالة الشركة: {st.label}. بعض الإجراءات غير متاحة قبل الاعتماد.</Notice> : null}
              <div className="grid c3">
                <Stat label="الموظفون" value={<span className="num">{c.employeesCount} / {c.maxEmployees}</span>} />
                <Stat label="ساعات كل موظف شهرياً" value={<span className="num">{c.monthlyHoursPerEmployee}</span>} />
                <Stat label="حالة الباقة" value={c.package.active ? "سارية" : "غير فعّالة"} tone={c.package.active ? "ok" : "warn"} />
              </div>

              <div className="split">
                <Panel title="الباقة">
                  <dl>
                    <KV label="حالة الشركة">
                      <Badge tone={st.tone}>{st.label}</Badge>
                    </KV>
                    <KV label="الباقة">{c.package.active ? <Badge tone="ok">سارية</Badge> : <Badge tone="warn">منتهية أو غير مدفوعة</Badge>}</KV>
                    {c.package.expiresAt ? (
                      <KV label="تنتهي في">
                        {fmtDate(c.package.expiresAt)} <span className="muted">({fmtDaysLeft(c.package.expiresAt)})</span>
                      </KV>
                    ) : null}
                    <KV label="السعر">{fmtMoney(c.package.price)} لكل 30 يوماً</KV>
                  </dl>
                  <p className="muted">
                    أول دفع أو تجديد باقة منتهية يمنح كل موظف {fmtHours(c.monthlyHoursPerEmployee)}. الدفع محاكى.
                  </p>
                  <div>
                    <Button variant="amber" disabled={c.status !== "APPROVED"} onClick={() => setPayOpen(true)}>
                      {c.package.active ? "تجديد الباقة" : "دفع الباقة"}
                    </Button>
                  </div>
                </Panel>
                <Panel title="الموظفون">
                  <p className="muted">
                    لديك <span className="num">{c.employeesCount}</span> موظفاً من أصل <span className="num">{c.maxEmployees}</span>.
                  </p>
                  <Link className="btn primary" href="/company/employees">
                    إدارة الموظفين
                  </Link>
                </Panel>
              </div>

              <Modal
                open={payOpen}
                title="دفع الباقة"
                onClose={() => setPayOpen(false)}
                footer={
                  <>
                    <Button variant="amber" busy={busy} onClick={pay}>
                      دفع {fmtMoney(c.package.price)}
                    </Button>
                    <Button variant="ghost" onClick={() => setPayOpen(false)}>
                      تراجع
                    </Button>
                  </>
                }
              >
                <p>سيتم تفعيل الباقة لمدة 30 يوماً، وقد تُمنح الساعات الشهرية لموظفيك الحاليين.</p>
              </Modal>
            </>
          );
        }}
      </Load>
    </>
  );
}
