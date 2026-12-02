"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useAction, useAsync } from "@/lib/hooks";
import type { Dispute } from "@/lib/types";
import { DisputeView } from "@/components/dispute-view";
import { Button, Field, Load, Notice, PageHeader, Panel } from "@/components/ui";

export default function DisputeDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const state = useAsync(() => api.get<Dispute>(`/disputes/${id}`), [id]);
  const { busy, run } = useAction();
  const [reply, setReply] = useState("");

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const r = await run(() => api.post(`/disputes/${id}/reply`, { reply: reply.trim() }), "تم إرسال ردّك");
    if (r !== undefined) state.reload();
  }

  return (
    <Load state={state}>
      {(d) => {
        const isProvider = user?.id === d.agreement.providerId;
        return (
          <>
            <PageHeader title={`نزاع #${d.id}`} />
            {d.status === "AWAITING_PROVIDER" && isProvider ? (
              <Panel title="ردّك على الاعتراض">
                <Notice tone="warn">لديك مهلة للرد نصاً. بعد ردّك يصبح النزاع جاهزاً لقرار الإدارة.</Notice>
                <form className="form" onSubmit={send}>
                  <Field label="ردّك">
                    {(fid) => <textarea id={fid} className="textarea" required value={reply} onChange={(e) => setReply(e.target.value)} />}
                  </Field>
                  <div>
                    <Button type="submit" busy={busy}>
                      إرسال الرد
                    </Button>
                  </div>
                </form>
              </Panel>
            ) : null}
            <DisputeView d={d} agreementHref={`/client/agreements/${d.agreement.id}`} />
          </>
        );
      }}
    </Load>
  );
}
