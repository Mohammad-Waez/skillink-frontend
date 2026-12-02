"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAction, useAsync } from "@/lib/hooks";
import { fmtDate, ROLE_LABEL } from "@/lib/format";
import type { AdminUser, Paged, Role } from "@/lib/types";
import { Badge, Button, Empty, Field, Load, Modal, PageHeader, Pagination, Panel } from "@/components/ui";

export default function AdminUsers() {
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [role, setRole] = useState<"" | Role>("");
  const [active, setActive] = useState<"" | "true" | "false">("");
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState<AdminUser | null>(null);
  const { busy, run } = useAction();

  useEffect(() => {
    const t = setTimeout(() => setQ(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);
  useEffect(() => setPage(1), [q, role, active]);

  const list = useAsync(
    () => api.get<Paged<AdminUser>>("/admin/users", { page, limit: 10, role, isActive: active, search: q }),
    [page, q, role, active],
  );

  async function toggle() {
    if (!target) return;
    const path = target.isActive ? "disable" : "enable";
    const r = await run(() => api.post(`/admin/users/${target.id}/${path}`), target.isActive ? "تم تعطيل الحساب" : "تم تفعيل الحساب");
    if (r !== undefined) {
      setTarget(null);
      list.reload();
    }
  }

  return (
    <>
      <PageHeader title="المستخدمون" sub="تعطيل الحساب بدل حذفه، ولا يُسمح به أثناء وجود اتفاقيات جارية أو مسلَّمة أو متنازع عليها." />
      <div className="filters">
        <Field label="بحث">
          {(id) => <input id={id} className="input" placeholder="الاسم أو البريد" value={search} onChange={(e) => setSearch(e.target.value)} />}
        </Field>
        <Field label="الدور">
          {(id) => (
            <select id={id} className="select" value={role} onChange={(e) => setRole(e.target.value as "" | Role)}>
              <option value="">الكل</option>
              {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABEL[r]}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="الحالة">
          {(id) => (
            <select id={id} className="select" value={active} onChange={(e) => setActive(e.target.value as "" | "true" | "false")}>
              <option value="">الكل</option>
              <option value="true">فعّال</option>
              <option value="false">معطّل</option>
            </select>
          )}
        </Field>
      </div>

      <Panel flush>
        <Load state={list}>
          {(d) =>
            d.items.length === 0 ? (
              <Empty title="لا توجد نتائج" />
            ) : (
              <>
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>المستخدم</th>
                        <th>الدور</th>
                        <th>الساعات</th>
                        <th>العضوية</th>
                        <th>الحالة</th>
                        <th>انضم</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {d.items.map((u) => (
                        <tr key={u.id}>
                          <td>
                            <div>{u.name}</div>
                            <div className="muted ltr">{u.email}</div>
                          </td>
                          <td>{ROLE_LABEL[u.role] ?? u.role}</td>
                          <td className="num">
                            {u.hoursBalance - u.hoursReserved} / {u.hoursBalance}
                          </td>
                          <td>{u.untilPremium && new Date(u.untilPremium) > new Date() ? <Badge tone="ok">مميزة</Badge> : "—"}</td>
                          <td>{u.isActive ? <Badge tone="ok">فعّال</Badge> : <Badge tone="danger">معطّل</Badge>}</td>
                          <td>{fmtDate(u.createdAt)}</td>
                          <td>
                            {u.role !== "ADMIN" ? (
                              <Button small variant="ghost" onClick={() => setTarget(u)}>
                                {u.isActive ? "تعطيل" : "تفعيل"}
                              </Button>
                            ) : null}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Pagination meta={d.meta} onPage={setPage} />
              </>
            )
          }
        </Load>
      </Panel>

      <Modal
        open={target !== null}
        title={target?.isActive ? "تعطيل الحساب" : "تفعيل الحساب"}
        onClose={() => setTarget(null)}
        footer={
          <>
            <Button variant={target?.isActive ? "danger" : "primary"} busy={busy} onClick={toggle}>
              تأكيد
            </Button>
            <Button variant="ghost" onClick={() => setTarget(null)}>
              تراجع
            </Button>
          </>
        }
      >
        <p>
          {target?.isActive ? `لن يتمكن ${target?.name} من تسجيل الدخول حتى يُعاد تفعيل حسابه.` : `سيتمكن ${target?.name} من الدخول مجدداً.`}
        </p>
      </Modal>
    </>
  );
}
