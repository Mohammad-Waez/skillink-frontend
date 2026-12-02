"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { useAction, useAsync } from "@/lib/hooks";
import type { Category, Skill } from "@/lib/types";
import { Badge, Button, Empty, Field, Load, Modal, PageHeader, Panel } from "@/components/ui";

export default function SkillsPage() {
  const skills = useAsync(() => api.get<Skill[]>("/skills/me"), []);
  const cats = useAsync(() => api.get<Category[]>("/categories"), []);
  const { busy, run } = useAction();

  const [editing, setEditing] = useState<Skill | "new" | null>(null);
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [removing, setRemoving] = useState<Skill | null>(null);

  function open(s: Skill | "new") {
    setEditing(s);
    if (s === "new") {
      setCategoryId("");
      setDescription("");
    } else {
      setCategoryId(String(s.categoryId));
      setDescription(s.description);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const ok =
      editing === "new"
        ? await run(
            () => api.post("/skills", { categoryId: Number(categoryId), kind: "OFFER", description: description.trim() }),
            "تمت إضافة المهارة",
          )
        : await run(
            () => api.patch(`/skills/${editing.id}`, { categoryId: Number(categoryId), description: description.trim() }),
            "تم تحديث المهارة",
          );
    if (ok !== undefined) {
      setEditing(null);
      skills.reload();
    }
  }

  async function remove() {
    if (!removing) return;
    const ok = await run(() => api.del(`/skills/${removing.id}`), "تم حذف المهارة");
    if (ok !== undefined) {
      setRemoving(null);
      skills.reload();
    }
  }

  return (
    <>
      <PageHeader
        title="مهاراتي"
        sub="المهارات التي تقدّمها للآخرين. أول مهارة تضيفها تصبح الأساسية تلقائياً."
        actions={<Button onClick={() => open("new")}>إضافة مهارة</Button>}
      />
      <Panel flush>
        <Load state={skills}>
          {(list) =>
            list.length === 0 ? (
              <Empty title="لم تضف مهارات بعد">أضف مهارة واحدة على الأقل ليتمكن الآخرون من طلب خدماتك.</Empty>
            ) : (
              <ul className="list">
                {list.map((s) => (
                  <li key={s.id}>
                    <div className="main-col">
                      <span className="title">{s.description}</span>
                      <span className="meta">
                        <Badge tone="info">{s.category.name}</Badge>
                        {s.isPrimary ? <Badge tone="ok">أساسية</Badge> : null}
                      </span>
                    </div>
                    <div className="row-flex">
                      <Button variant="ghost" small onClick={() => open(s)}>
                        تعديل
                      </Button>
                      <Button variant="ghost" small onClick={() => setRemoving(s)}>
                        حذف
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
        title={editing === "new" ? "إضافة مهارة" : "تعديل المهارة"}
        onClose={() => setEditing(null)}
        footer={
          <>
            <Button busy={busy} onClick={() => (document.getElementById("skill-form") as HTMLFormElement | null)?.requestSubmit()}>
              حفظ
            </Button>
            <Button variant="ghost" onClick={() => setEditing(null)}>
              إلغاء
            </Button>
          </>
        }
      >
        <form id="skill-form" className="form" onSubmit={save}>
          <Field label="التصنيف" hint="لا يمكن تكرار نفس التصنيف.">
            {(id) => (
              <select id={id} className="select" required value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                <option value="" disabled>
                  اختر تصنيفاً
                </option>
                {cats.data?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="وصف ما تقدّمه">
            {(id) => (
              <textarea id={id} className="textarea" required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="مثال: أعلّم الإنجليزية للمبتدئين" />
            )}
          </Field>
        </form>
      </Modal>

      <Modal
        open={removing !== null}
        title="حذف المهارة"
        onClose={() => setRemoving(null)}
        footer={
          <>
            <Button variant="danger" busy={busy} onClick={remove}>
              نعم، احذف
            </Button>
            <Button variant="ghost" onClick={() => setRemoving(null)}>
              تراجع
            </Button>
          </>
        }
      >
        <p>سيتم حذف «{removing?.description}». المهارة الأساسية لا تُحذف إلا إذا كانت لديك مهارة أخرى تقدّمها.</p>
      </Modal>
    </>
  );
}
