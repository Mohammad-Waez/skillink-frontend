"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAsync } from "@/lib/hooks";
import { SESSION_LABEL } from "@/lib/format";
import type { Category, Paged, SessionType, Suggestion } from "@/lib/types";
import { Avatar, Badge, Button, Empty, Field, Load, PageHeader, Pagination, Segmented, Stars } from "@/components/ui";
import { RequestModal } from "@/components/request-modal";

type Mode = "suggestions" | "search";

export default function DiscoverPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("suggestions");
  const [categoryId, setCategoryId] = useState("");
  const [sessionType, setSessionType] = useState<"" | SessionType>("");
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState<Suggestion | null>(null);

  const cats = useAsync(() => api.get<Category[]>("/categories"), []);

  useEffect(() => setPage(1), [mode, categoryId, sessionType]);

  const list = useAsync(async () => {
    if (mode === "search") {
      if (!categoryId) return null;
      return api.get<Paged<Suggestion>>("/matching/search", { categoryId, page, limit: 9, sessionType });
    }
    return api.get<Paged<Suggestion>>("/matching/suggestions", { page, limit: 9, sessionType });
  }, [mode, categoryId, sessionType, page]);

  return (
    <>
      <PageHeader title="اكتشف مقدّمين" sub="ابحث عمّن يقدّم ما تريد تعلّمه، ثم أرسل طلباً ليردّ عليك بعرض." />

      <div className="filters">
        <Segmented
          label="طريقة العرض"
          value={mode}
          onChange={setMode}
          options={[
            { value: "suggestions", label: "اقتراحات لي" },
            { value: "search", label: "بحث بتصنيف" },
          ]}
        />
        {mode === "search" ? (
          <Field label="التصنيف">
            {(id) => (
              <select id={id} className="select" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                <option value="">اختر تصنيفاً</option>
                {cats.data?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
        ) : null}
        <Field label="نوع الجلسة">
          {(id) => (
            <select id={id} className="select" value={sessionType} onChange={(e) => setSessionType(e.target.value as "" | SessionType)}>
              <option value="">الكل</option>
              <option value="ONLINE">{SESSION_LABEL.ONLINE}</option>
              <option value="IN_PERSON">{SESSION_LABEL.IN_PERSON}</option>
            </select>
          )}
        </Field>
      </div>

      <Load state={list}>
        {(d) => {
          if (d === null) return <Empty title="اختر تصنيفاً">حدّد التصنيف الذي تبحث فيه لتظهر النتائج.</Empty>;
          if (d.items.length === 0)
            return (
              <Empty title="لا توجد نتائج">
                {mode === "suggestions" ? "الاقتراحات تعتمد على المهارات التي تريد تعلّمها. جرّب البحث بتصنيف." : "لا يوجد مقدّمون في هذا التصنيف الآن."}
              </Empty>
            );
          return (
            <>
              <div className="grid c3">
                {d.items.map((s) => (
                  <article key={s.skillId} className="person">
                    <div className="top">
                      <Avatar name={s.user.name} src={s.user.avatarUrl} size={44} />
                      <div>
                        <Link href={`/client/users/${s.user.id}`} className="skill">
                          {s.user.name}
                        </Link>
                        <div className="muted">{s.user.location ?? "—"}</div>
                      </div>
                    </div>
                    <p className="skill">{s.description}</p>
                    <div className="tags">
                      <Badge tone="info">{s.category.name}</Badge>
                      <Badge>{SESSION_LABEL[s.user.sessionPreference]}</Badge>
                      {s.isMutual ? <Badge tone="ok">تبادل متطابق</Badge> : null}
                      {s.isVerified ? <Badge tone="ok">موثّق</Badge> : null}
                    </div>
                    <Stars value={s.ratingAverage} count={s.ratingCount} />
                    <div className="foot">
                      <Button small onClick={() => setTarget(s)}>
                        اطلب الخدمة
                      </Button>
                      <Link className="btn ghost sm" href={`/client/users/${s.user.id}`}>
                        الملف
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
              <Pagination meta={d.meta} onPage={setPage} />
            </>
          );
        }}
      </Load>

      {target ? (
        <RequestModal
          open
          onClose={() => setTarget(null)}
          skillId={target.skillId}
          providerName={target.user.name}
          skillText={target.description}
          onCreated={(r) => router.push(`/client/requests/${r.id}`)}
        />
      ) : null}
    </>
  );
}
