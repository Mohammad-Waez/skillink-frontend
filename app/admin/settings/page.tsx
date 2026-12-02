"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { useAction, useAsync } from "@/lib/hooks";
import { fmtDateTime, SETTING_LABEL } from "@/lib/format";
import type { Setting } from "@/lib/types";
import { Button, Empty, Field, Load, Modal, PageHeader, Panel } from "@/components/ui";

export default function AdminSettings() {
  const list = useAsync(() => api.get<Setting[]>("/admin/settings"), []);
  const { busy, run } = useAction();
  const [editing, setEditing] = useState<Setting | null>(null);
  const [value, setValue] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const r = await run(() => api.patch(`/admin/settings/${editing.key}`, { value: value.trim() }), "تم حفظ الإعداد");
    if (r) {
      setEditing(null);
      list.reload();
    }
  }

  return (
    <>
      <PageHeader title="الإعدادات" sub="تُتحقق القيم من النوع والحدود في الخادم، ويُمسح الكاش فور الحفظ." />
      <Panel flush>
        <Load state={list}>
          {(items) =>
            items.length === 0 ? (
              <Empty title="لا توجد إعدادات" />
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>الإعداد</th>
                      <th>القيمة</th>
                      <th>آخر تعديل</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((s) => (
                      <tr key={s.key}>
                        <td>
                          <div>{SETTING_LABEL[s.key] ?? s.key}</div>
                          <div className="muted ltr">{s.key}</div>
                        </td>
                        <td className="num">{s.value}</td>
                        <td>{fmtDateTime(s.updatedAt)}</td>
                        <td>
                          <Button
                            small
                            variant="ghost"
                            onClick={() => {
                              setEditing(s);
                              setValue(s.value);
                            }}
                          >
                            تعديل
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          }
        </Load>
      </Panel>

      <Modal
        open={editing !== null}
        title={editing ? SETTING_LABEL[editing.key] ?? editing.key : ""}
        onClose={() => setEditing(null)}
        footer={
          <>
            <Button busy={busy} onClick={() => (document.getElementById("setting-form") as HTMLFormElement | null)?.requestSubmit()}>
              حفظ
            </Button>
            <Button variant="ghost" onClick={() => setEditing(null)}>
              إلغاء
            </Button>
          </>
        }
      >
        <form id="setting-form" className="form" onSubmit={save}>
          <Field label="القيمة الجديدة">{(id) => <input id={id} className="input" dir="ltr" required value={value} onChange={(e) => setValue(e.target.value)} />}</Field>
        </form>
      </Modal>
    </>
  );
}
