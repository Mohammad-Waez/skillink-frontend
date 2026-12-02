"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useAsync } from "@/lib/hooks";
import { fmtDate, SESSION_LABEL } from "@/lib/format";
import type { PublicProfile, UserRatings } from "@/lib/types";
import { Avatar, Badge, Button, Empty, Load, PageHeader, Pagination, Panel, Stars } from "@/components/ui";
import { RequestModal } from "@/components/request-modal";

export default function PublicProfilePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [skill, setSkill] = useState<PublicProfile["skills"][number] | null>(null);

  const profile = useAsync(() => api.get<PublicProfile>(`/users/${id}`), [id]);
  const ratings = useAsync(() => api.get<UserRatings>(`/ratings/user/${id}`, { page, limit: 5 }), [id, page]);
  const isMe = user?.id === Number(id);

  return (
    <>
      <Load state={profile}>
        {(p) => (
          <>
            <PageHeader title={p.name} sub={p.location ?? undefined} />
            <Panel>
              <div className="row-flex">
                <Avatar name={p.name} src={p.avatarUrl} size={72} />
                <div className="stack">
                  <div className="row-flex">
                    <Badge>{SESSION_LABEL[p.sessionPreference]}</Badge>
                    {p.isVerified ? <Badge tone="ok">موثّق</Badge> : null}
                    {p.badges.trusted ? <Badge tone="ok">موثوق</Badge> : null}
                    {p.badges.expert ? <Badge tone="ok">خبير</Badge> : null}
                  </div>
                  <Stars value={p.ratingAverage} count={p.ratingCount} />
                  <span className="muted">
                    انضم في {fmtDate(p.createdAt)} · أنجز <span className="num">{p.badges.progress.completedAsProvider}</span> خدمة
                  </span>
                </div>
              </div>
            </Panel>

            <Panel title="ما يقدّمه" flush>
              {p.skills.length === 0 ? (
                <Empty title="لا يقدّم مهارات حالياً" />
              ) : (
                <ul className="list">
                  {p.skills.map((s) => (
                    <li key={s.id}>
                      <div className="main-col">
                        <span className="title">{s.description}</span>
                        <span className="meta">
                          <Badge tone="info">{s.category.name}</Badge>
                          {s.isPrimary ? <Badge tone="ok">أساسية</Badge> : null}
                        </span>
                      </div>
                      {!isMe ? (
                        <Button small onClick={() => setSkill(s)}>
                          اطلب الخدمة
                        </Button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            {skill ? (
              <RequestModal
                open
                onClose={() => setSkill(null)}
                skillId={skill.id}
                providerName={p.name}
                skillText={skill.description}
                onCreated={(r) => router.push(`/client/requests/${r.id}`)}
              />
            ) : null}
          </>
        )}
      </Load>

      <Panel title="التقييمات" flush>
        <Load state={ratings}>
          {(r) =>
            r.items.length === 0 ? (
              <Empty title="لا توجد تقييمات بعد" />
            ) : (
              <>
                <ul className="list">
                  {r.items.map((x) => (
                    <li key={x.id}>
                      <div className="main-col">
                        <span className="title">
                          <Stars value={x.stars} />
                        </span>
                        {x.comment ? <span>{x.comment}</span> : null}
                        <span className="meta">
                          {x.rater.name} · {fmtDate(x.createdAt)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
                <Pagination meta={r.meta} onPage={setPage} />
              </>
            )
          }
        </Load>
      </Panel>
    </>
  );
}
