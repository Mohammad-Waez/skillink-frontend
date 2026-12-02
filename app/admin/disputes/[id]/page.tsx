"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { useAction, useAsync } from "@/lib/hooks";
import { DECISION_LABEL, fmtHours } from "@/lib/format";
import type { Dispute, DisputeDecision } from "@/lib/types";
import { DisputeView } from "@/components/dispute-view";
import { Button, Field, Load, Notice, PageHeader, Panel } from "@/components/ui";

export default function AdminDisputeDetail() {
  const { id } = useParams<{ id: string }>();
  const state = useAsync(() => api.get<Dispute>(`/disputes/${id}`), [id]);
  const { busy, run } = useAction();
  const [decision, setDecision] = useState<DisputeDecision>("SPLIT");
  const [providerHours, setProviderHours] = useState("1");

  async function decide(e: React.FormEvent) {
    e.preventDefault();
    const body = decision === "SPLIT" ? { decision, providerHours: Number(providerHours) } : { decision };
    const r = await run(() => api.post(`/admin/disputes/${id}/decide`, body), "تم حسم النزاع");
    if (r) state.reload();
  }

  return (
    <Load state={state}>
      {(d) => {
        const total = d.agreement.hours;
        const canDecide = d.status === "OPEN";
        return (
          <>
            <PageHeader title={`نزاع #${d.id}`} />
            {d.status === "AWAITING_PROVIDER" ? <Notice tone="warn">المقدّم لم يرد بعد. يصبح النزاع جاهزاً للقرار بعد ردّه أو انتهاء المهلة.</Notice> : null}
            <DisputeView d={d} />
            {canDecide ? (
              <Panel title="القرار النهائي">
                <form className="form" onSubmit={decide}>
                  <fieldset style={{ border: 0, padding: 0, margin: 0 }} className="stack">
                    <legend className="sr">اختر القرار</legend>
                    {(["FOR_PROVIDER", "SPLIT", "FOR_STUDENT"] as DisputeDecision[]).map((k) => (
                      <label key={k} className="row-flex">
                        <input type="radio" name="decision" checked={decision === k} onChange={() => setDecision(k)} />
                        <span>
                          <strong>{DECISION_LABEL[k]}</strong>
                          <span className="muted">
                            {" — "}
                            {k === "FOR_PROVIDER" ? `كل الساعات (${fmtHours(total)}) للمقدّم وتصبح الاتفاقية مكتملة.` : k === "FOR_STUDENT" ? "تعود كل الساعات للطالب وتُلغى الاتفاقية." : "توزيع الساعات بين الطرفين."}
                          </span>
                        </span>
                      </label>
                    ))}
                  </fieldset>
                  {decision === "SPLIT" ? (
                    <Field label="ساعات المقدّم" hint={total > 1 ? `رقم صحيح من 1 إلى ${total - 1}، والباقي يعود للطالب.` : "الاتفاقية ساعة واحدة، لا يمكن تقسيمها."}>
                      {(fid) => (
                        <input
                          id={fid}
                          className="input"
                          type="number"
                          min={1}
                          max={Math.max(total - 1, 1)}
                          step={1}
                          required
                          value={providerHours}
                          onChange={(e) => setProviderHours(e.target.value)}
                        />
                      )}
                    </Field>
                  ) : null}
                  <Notice tone="warn">القرار نهائي ولا يمكن التراجع عنه.</Notice>
                  <div>
                    <Button type="submit" busy={busy} disabled={decision === "SPLIT" && total <= 1}>
                      اعتماد القرار
                    </Button>
                  </div>
                </form>
              </Panel>
            ) : null}
          </>
        );
      }}
    </Load>
  );
}
