"use client";

import Link from "next/link";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useAction, useAsync } from "@/lib/hooks";
import { fmtDateTime, fmtDaysLeft, fmtHours, lookup, REQUEST_STATUS, SESSION_LABEL } from "@/lib/format";
import type { Agreement, HoursSummary, ServiceRequest, SessionType } from "@/lib/types";
import { Avatar, Badge, Button, Field, KV, Load, Modal, Notice, PageHeader, Panel } from "@/components/ui";

export default function RequestDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, refreshUser } = useAuth();
  const state = useAsync(() => api.get<ServiceRequest>(`/requests/${id}`), [id]);
  const hours = useAsync(() => api.get<HoursSummary>("/hours/me"), []);
  const { busy, run } = useAction();

  const [offerOpen, setOfferOpen] = useState(false);
  const [offerHours, setOfferHours] = useState("1");
  const [offerDays, setOfferDays] = useState("7");
  const [offerType, setOfferType] = useState<SessionType>("ONLINE");
  const [confirm, setConfirm] = useState<null | "reject" | "cancel" | "decline">(null);

  async function act(fn: () => Promise<unknown>, msg: string) {
    const r = await run(fn, msg);
    if (r !== undefined) {
      state.reload();
      return true;
    }
    return false;
  }

  async function makeOffer(e: React.FormEvent) {
    e.preventDefault();
    const ok = await act(
      () => api.post(`/requests/${id}/offer`, { hours: Number(offerHours), deliveryDays: Number(offerDays), sessionType: offerType }),
      "تم إرسال العرض",
    );
    if (ok) setOfferOpen(false);
  }

  async function accept() {
    const a = await run(() => api.post<Agreement>("/agreements", { requestId: Number(id) }), "تم قبول العرض وحجز الساعات");
    if (a) {
      refreshUser();
      router.push(`/client/agreements/${a.id}`);
    }
  }

  async function doConfirm() {
    if (!confirm) return;
    const path = { reject: "reject", cancel: "cancel", decline: "decline-offer" }[confirm];
    const msg = { reject: "تم رفض الطلب", cancel: "تم إلغاء الطلب", decline: "تم رفض العرض" }[confirm];
    const ok = await act(() => api.post(`/requests/${id}/${path}`), msg);
    if (ok) setConfirm(null);
  }

  return (
    <Load state={state}>
      {(r) => {
        const isProvider = user?.id === r.providerId;
        const isStudent = user?.id === r.studentId;
        const st = lookup(REQUEST_STATUS, r.status);
        const open = r.status === "PENDING" || r.status === "OFFERED";
        const short = r.status === "OFFERED" && isStudent && hours.data && r.offerHours ? hours.data.available < r.offerHours : false;
        return (
          <>
            <PageHeader
              title={`طلب #${r.id}`}
              sub={r.skill.category.name}
              actions={<Badge tone={st.tone}>{st.label}</Badge>}
            />

            <div className="split">
              <Panel title="تفاصيل الطلب">
                <p className="quote">{r.description}</p>
                <dl>
                  <KV label="المهارة المطلوبة">{r.skill.description}</KV>
                  <KV label="الطالب">
                    <Link href={`/client/users/${r.student.id}`} className="row-flex">
                      <Avatar name={r.student.name} src={r.student.avatarUrl} size={28} /> {r.student.name}
                    </Link>
                  </KV>
                  <KV label="المقدّم">
                    <Link href={`/client/users/${r.provider.id}`} className="row-flex">
                      <Avatar name={r.provider.name} src={r.provider.avatarUrl} size={28} /> {r.provider.name}
                    </Link>
                  </KV>
                  <KV label="أُرسل">{fmtDateTime(r.createdAt)}</KV>
                  {open ? <KV label="صلاحية الطلب">{fmtDaysLeft(r.expiresAt)}</KV> : null}
                </dl>
              </Panel>

              <div className="stack">
                {r.offerHours ? (
                  <Panel title="عرض المقدّم">
                    <dl>
                      <KV label="الساعات">{fmtHours(r.offerHours)}</KV>
                      <KV label="مدة التسليم">
                        <span className="num">{r.offerDeliveryDays}</span> يوماً
                      </KV>
                      <KV label="نوع الجلسة">{r.offerSessionType ? SESSION_LABEL[r.offerSessionType] : "—"}</KV>
                    </dl>
                  </Panel>
                ) : null}

                <Panel title="الإجراءات">
                  {r.agreement ? (
                    <Link className="btn primary" href={`/client/agreements/${r.agreement.id}`}>
                      فتح الاتفاقية
                    </Link>
                  ) : null}

                  {isProvider && r.status === "PENDING" ? (
                    <div className="stack">
                      <Button onClick={() => setOfferOpen(true)}>تقديم عرض</Button>
                      <Button variant="ghost" onClick={() => setConfirm("reject")}>
                        رفض الطلب
                      </Button>
                    </div>
                  ) : null}

                  {isStudent && r.status === "PENDING" ? (
                    <>
                      <p className="muted">يمكنك إلغاء الطلب قبل رد المقدّم فقط.</p>
                      <Button variant="ghost" onClick={() => setConfirm("cancel")}>
                        إلغاء الطلب
                      </Button>
                    </>
                  ) : null}

                  {isStudent && r.status === "OFFERED" ? (
                    <div className="stack">
                      {short ? (
                        <Notice tone="warn">
                          <span>
                            رصيدك المتاح <span className="num">{hours.data?.available}</span> أقل من العرض. اشترِ ساعات أولاً.
                          </span>
                          <Link className="btn amber sm" href="/client/wallet">
                            شراء ساعات
                          </Link>
                        </Notice>
                      ) : (
                        <p className="muted">عند القبول تُحجز {fmtHours(r.offerHours ?? 0)} من رصيدك حتى تؤكد الاستلام.</p>
                      )}
                      <Button onClick={accept} busy={busy}>
                        قبول العرض
                      </Button>
                      <Button variant="ghost" onClick={() => setConfirm("decline")}>
                        رفض العرض
                      </Button>
                    </div>
                  ) : null}

                  {isProvider && r.status === "OFFERED" ? <p className="muted">بانتظار قرار الطالب على عرضك.</p> : null}
                  {!open && !r.agreement ? <p className="muted">لا توجد إجراءات متاحة على هذا الطلب.</p> : null}
                </Panel>
              </div>
            </div>

            <Modal
              open={offerOpen}
              title="تقديم عرض"
              onClose={() => setOfferOpen(false)}
              footer={
                <>
                  <Button busy={busy} onClick={() => (document.getElementById("offer-form") as HTMLFormElement | null)?.requestSubmit()}>
                    إرسال العرض
                  </Button>
                  <Button variant="ghost" onClick={() => setOfferOpen(false)}>
                    إلغاء
                  </Button>
                </>
              }
            >
              <form id="offer-form" className="form" onSubmit={makeOffer}>
                <div className="form-row">
                  <Field label="عدد الساعات" hint="رقم صحيح من 1 إلى 100.">
                    {(fid) => <input id={fid} className="input" type="number" min={1} max={100} step={1} required value={offerHours} onChange={(e) => setOfferHours(e.target.value)} />}
                  </Field>
                  <Field label="أيام التسليم" hint="من 1 إلى 90 يوماً.">
                    {(fid) => <input id={fid} className="input" type="number" min={1} max={90} step={1} required value={offerDays} onChange={(e) => setOfferDays(e.target.value)} />}
                  </Field>
                </div>
                <Field label="نوع الجلسة">
                  {(fid) => (
                    <select id={fid} className="select" value={offerType} onChange={(e) => setOfferType(e.target.value as SessionType)}>
                      <option value="ONLINE">{SESSION_LABEL.ONLINE}</option>
                      <option value="IN_PERSON">{SESSION_LABEL.IN_PERSON}</option>
                    </select>
                  )}
                </Field>
                <p className="hint">لا توجد عروض مضادة: إذا رفض الطالب عرضك ينتهي الطلب.</p>
              </form>
            </Modal>

            <Modal
              open={confirm !== null}
              title={confirm === "reject" ? "رفض الطلب" : confirm === "cancel" ? "إلغاء الطلب" : "رفض العرض"}
              onClose={() => setConfirm(null)}
              footer={
                <>
                  <Button variant="danger" busy={busy} onClick={doConfirm}>
                    تأكيد
                  </Button>
                  <Button variant="ghost" onClick={() => setConfirm(null)}>
                    تراجع
                  </Button>
                </>
              }
            >
              <p>لا يمكن التراجع عن هذا الإجراء. هل تريد المتابعة؟</p>
            </Modal>
          </>
        );
      }}
    </Load>
  );
}
