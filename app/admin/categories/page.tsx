"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { useAction, useAsync } from "@/lib/hooks";
import { fmtDate } from "@/lib/format";
import type { Category } from "@/lib/types";
import { Badge, Button, Empty, Field, Load, Modal, PageHeader, Panel } from "@/components/ui";

export default function AdminCategories() {
  const list = useAsync(() => api.get<Category[]>("/categories/all"), []);
  const { busy, run } = useAction();
  const [newName, setNewName] = useState("");
  const [editing, setEditing] = useState<Category | null>(null);
  const [editName, setEditName] = useState("");

  async function create(e: React.FormEvent) {
    e.preventDefault();
    const r = await run(() => api.post("/categories", { name: newName.trim() }), "تمت إضافة التصنيف");
    if (r) {
      setNewName("");
      list.reload();
    }
  }

  async function toggleHidden(c: Category) {
    const r = await run(() => api.patch(`/categories/${c.id}`, { isHidden: !c.isHidden }), c.isHidden ? "أصبح التصنيف ظاهراً" : "تم إخفاء التصنيف");
    if (r) list.reload();
  }

  async function rename(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const r = await run(() => api.patch(`/categories/${editing.id}`, { name: editName.trim() }), "تم تعديل الاسم");
    if (r) {
      setEditing(null);
      list.reload();
    }
  }

  return (
    <>
      <PageHeader title="التصنيفات" sub="لا يمكن حذف التصنيفات، فقط إخفاؤها عن المستخدمين." />
      <Panel title="إضافة تصنيف">
        <form className="filters" onSubmit={create}>
          <Field label="اسم التصنيف">{(id) => <input id={id} className="input" required value={newName} onChange={(e) => setNewName(e.target.value)} />}</Field>
          <Button type="submit" busy={busy}>
            إضافة
          </Button>
        </form>
      </Panel>
      <Panel flush>
        <Load state={list}>
          {(items) =>
            items.length === 0 ? (
              <Empty title="لا توجد تصنيفات" />
            ) : (
              <ul className="list">
                {items.map((c) => (
                  <li key={c.id}>
                    <div className="main-col">
                      <span className="title">{c.name}</span>
                      <span className="meta">أُضيف {fmtDate(c.createdAt)}</span>
                    </div>
                    <div className="row-flex">
                      {c.isHidden ? <Badge tone="warn">مخفي</Badge> : <Badge tone="ok">ظاهر</Badge>}
                      <Button
                        variant="ghost"
                        small
                        onClick={() => {
                          setEditing(c);
                          setEditName(c.name);
                        }}
                      >
                        تعديل الاسم
                      </Button>
                      <Button variant="ghost" small onClick={() => toggleHidden(c)} disabled={busy}>
                        {c.isHidden ? "إظهار" : "إخفاء"}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )
          }
        </Load>
      </Panel>

      <Modal
        open={editing !== null}
        title="تعديل اسم التصنيف"
        onClose={() => setEditing(null)}
        footer={
          <>
            <Button busy={busy} onClick={() => (document.getElementById("cat-form") as HTMLFormElement | null)?.requestSubmit()}>
              حفظ
            </Button>
            <Button variant="ghost" onClick={() => setEditing(null)}>
              إلغاء
            </Button>
          </>
        }
      >
        <form id="cat-form" className="form" onSubmit={rename}>
          <Field label="الاسم">{(id) => <input id={id} className="input" required value={editName} onChange={(e) => setEditName(e.target.value)} />}</Field>
        </form>
      </Modal>
    </>
  );
}
