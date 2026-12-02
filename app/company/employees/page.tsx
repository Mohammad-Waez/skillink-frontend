"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { useAction, useAsync } from "@/lib/hooks";
import { fmtHours } from "@/lib/format";
import type { MyCompany } from "@/lib/types";
import { Badge, Button, Empty, Field, Load, Modal, Notice, PageHeader, Panel } from "@/components/ui";

export default function EmployeesPage() {
  const state = useAsync(() => api.get<MyCompany>("/companies/me"), []);
  const { busy, run } = useAction();
  const [email, setEmail] = useState("");
  const [removing, setRemoving] = useState<{ id: number; name: string } | null>(null);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const r = await run(() => api.post<{ name: string; hoursGranted: number }>("/companies/me/employees", { email: email.trim() }), "تمت إضافة الموظف");
    if (r) {
      setEmail("");
      state.reload();
    }
  }

  async function remove() {
    if (!removing) return;
    const r = await run(() => api.del(`/companies/me/employees/${removing.id}`), "تم فك ارتباط الموظف");
    if (r !== undefined) {
      setRemoving(null);
      state.reload();
    }
  }

  return (
    <>
      <PageHeader title="الموظفون" sub="أضف موظفين مسجّلين في Skillink ليحصلوا على الساعات الشهرية ومزايا العضوية." />
      <Load state={state}>
        {(c) => (
          <>
            {!c.package.active ? <Notice tone="warn">الباقة غير سارية. لا يمكن إضافة موظفين قبل دفع الباقة.</Notice> : null}
            <Panel title="إضافة موظف">
              <form className="filters" onSubmit={add}>
                <Field label="بريد الموظف">
                  {(id) => <input id={id} className="input" type="email" dir="ltr" required value={email} onChange={(e) => setEmail(e.target.value)} />}
                </Field>
                <Button type="submit" busy={busy} disabled={!c.package.active || c.employeesCount >= c.maxEmployees}>
                  إضافة
                </Button>
              </form>
              <p className="hint">
                يجب أن يكون الموظف مسجلاً وغير مرتبط بشركة أخرى. سيحصل على {fmtHours(c.monthlyHoursPerEmployee)}. المتاح <span className="num">{c.maxEmployees - c.employeesCount}</span> مقعد.
              </p>
            </Panel>

            <Panel title="قائمة الموظفين" flush>
              {c.employees.length === 0 ? (
                <Empty title="لا يوجد موظفون بعد" />
              ) : (
                <ul className="list">
                  {c.employees.map((e) => (
                    <li key={e.id}>
                      <div className="main-col">
                        <span className="title">{e.name}</span>
                        <span className="meta">
                          <span className="ltr">{e.email}</span>
                          {e.isActive ? <Badge tone="ok">فعّال</Badge> : <Badge>معطّل</Badge>}
                        </span>
                      </div>
                      <Button variant="ghost" small onClick={() => setRemoving({ id: e.id, name: e.name })}>
                        فك الارتباط
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </>
        )}
      </Load>

      <Modal
        open={removing !== null}
        title="فك ارتباط موظف"
        onClose={() => setRemoving(null)}
        footer={
          <>
            <Button variant="danger" busy={busy} onClick={remove}>
              فك الارتباط
            </Button>
            <Button variant="ghost" onClick={() => setRemoving(null)}>
              تراجع
            </Button>
          </>
        }
      >
        <p>سيُفك ارتباط {removing?.name} بالشركة. يحتفظ بساعاته التي حصل عليها وتنتهي مزاياه المميزة.</p>
      </Modal>
    </>
  );
}
