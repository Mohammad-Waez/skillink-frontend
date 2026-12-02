"use client";

import Link from "next/link";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useAction, useAsync } from "@/lib/hooks";
import { AGREEMENT_STATUS, fmtDate, fmtDateTime, fmtDaysLeft, fmtHours, lookup, SESSION_LABEL } from "@/lib/format";
import type { Agreement, AgreementRatings, Dispute } from "@/lib/types";
import { Badge, Button, Field, KV, Load, Modal, Notice, PageHeader, Panel, Stars, StarsInput } from "@/components/ui";

export default function AgreementDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, refreshUser } = useAuth();
  const state = useAsync(() => api.get<Agreement>(`/agreements/${id}`), [id]);
  const completed = state.data?.status === "COMPLETED";
  const ratings = useAsync(
    async () => (completed ? api.get<AgreementRatings>(`/ratings/agreement/${id}`) : null),
    [id, completed],
  );
  const { busy, run } = useAction();

  const [confirm, setConfirm] = useState<null | "deliver" | "confirm" | "cancel">(null);
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState("");

  async function simple(path: string, msg: string) {
    const r = await run(() => api.post(`/agreements/${id}/${path}`), msg);
    if (r !== undefined) {
      setConfirm(null);
      state.reload();
      refreshUser();
    }
  }

  async function openDispute(e: React.FormEvent) {
    e.preventDefault();
    const d = await run(() => api.post<Dispute>("/disputes", { agreementId: Number(id), reason: reason.trim() }), "تم فتح النزاع");
    if (d) {
      setDisputeOpen(false);
      router.push(`/client/disputes/${d.id}`);
    }
  }

  async function rate(e: React.FormEvent) {
    e.preventDefault();
    const r = await run(() => api.post("/ratings", { agreementId: Number(id), stars, comment: comment.trim() || undefined }), "تم إرسال تقييمك");
    if (r !== undefined) ratings.reload();
  }

  return (
    <Load state={state}>
      {(a) => {
        const isStudent = user?.id === a.studentId;
        const isProvider = user?.id === a.providerId;
        const other = isStudent ? a.provider : a.student;
        const st = lookup(AGREEMENT_STATUS, a.status);
        const overdue = new Date(a.deliveryDate).getTime() < Date.now();
        const canCancel = a.status === "ACTIVE" && (isProvider || (isStudent && overdue));
        const rt = ratings.data;
        return (
          <>
            <PageHeader title={`اتفاقية #${a.id}`} sub={a.request.skill.category.name} actions={<Badge tone={st.tone}>{st.label}</Badge>} />

            <div className="split">
              <Panel title="التفاصيل">
                <p className="quote">{a.request.description}</p>
                <dl>
                  <KV label="دورك">{isStudent ? "الطالب" : "المقدّم"}</KV>
                  <KV label={isStudent ? "المقدّم" : "الطالب"}>
                    <Link href={`/client/users/${other.id}`}>{other.name}</Link>
                  </KV>
                  {a.status !== "CANCELLED" && other.phone ? (
                    <KV label="جواله">
                      <span className="ltr">{other.phone}</span>
                    </KV>
                  ) : null}
                  {a.status !== "CANCELLED" && other.location ? <KV label="مكانه">{other.location}</KV> : null}
                  <KV label="الساعات">{fmtHours(a.hours)}</KV>
                  <KV label="نوع الجلسة">{SESSION_LABEL[a.sessionType]}</KV>
                  <KV label="موعد التسليم">
                    {fmtDate(a.deliveryDate)} {a.status === "ACTIVE" ? <span className="muted">({fmtDaysLeft(a.deliveryDate)})</span> : null}
                  </KV>
                  {a.deliveredAt ? <KV label="تاريخ التسليم">{fmtDateTime(a.deliveredAt)}</KV> : null}
                  {a.status === "DELIVERED" ? <KV label="التأكيد التلقائي">{fmtDateTime(a.autoConfirmAt)}</KV> : null}
                  {a.completedAt ? <KV label="اكتملت في">{fmtDateTime(a.completedAt)}</KV> : null}
                </dl>
              </Panel>

              <Panel title="الإجراءات">
                {a.status === "ACTIVE" && isProvider ? (
                  <div className="stack">
                    <p className="muted">عند انتهائك من العمل اضغط «تم التسليم» ليبدأ عدّ مهلة التأكيد.</p>
                    <Button onClick={() => setConfirm("deliver")}>تم التسليم</Button>
                  </div>
                ) : null}

                {a.status === "DELIVERED" && isStudent ? (
                  <div className="stack">
                    <p className="muted">إذا كان العمل مطابقاً أكّد الاستلام لتنتقل الساعات للمقدّم، وإلا اعترض.</p>
                    <Button onClick={() => setConfirm("confirm")}>تأكيد الاستلام</Button>
                    <Button variant="ghost" onClick={() => setDisputeOpen(true)}>
                      اعتراض وفتح نزاع
                    </Button>
                  </div>
                ) : null}
                {a.status === "DELIVERED" && isProvider ? (
                  <p className="muted">بانتظار تأكيد الطالب. سيُؤكَّد تلقائياً في {fmtDateTime(a.autoConfirmAt)}.</p>
                ) : null}

                {a.status === "DISPUTED" ? (
                  <div className="stack">
                    <Notice tone="warn">الاتفاقية قيد النزاع، وستحسمها الإدارة.</Notice>
                    {a.dispute ? (
                      <Link className="btn primary" href={`/client/disputes/${a.dispute.id}`}>
                        فتح النزاع
                      </Link>
                    ) : (
                      <Link className="btn ghost" href="/client/disputes">
                        نزاعاتي
                      </Link>
                    )}
                  </div>
                ) : null}

                {canCancel ? (
                  <div className="stack">
                    <p className="muted">{isProvider ? "يمكنك الإلغاء قبل التسليم، وتعود الساعات كاملة للطالب." : "انتهى موعد التسليم، يمكنك الإلغاء واسترجاع ساعاتك."}</p>
                    <Button variant="danger" onClick={() => setConfirm("cancel")}>
                      إلغاء الاتفاقية
                    </Button>
                  </div>
                ) : null}

                {a.status === "COMPLETED" || a.status === "CANCELLED" ? <p className="muted">هذه الاتفاقية منتهية.</p> : null}
                {a.status === "ACTIVE" && isStudent && !overdue ? <p className="muted">بانتظار تسليم المقدّم قبل {fmtDate(a.deliveryDate)}.</p> : null}
              </Panel>
            </div>

            {a.status === "COMPLETED" ? (
              <Panel title="التقييم">
                <Load state={ratings}>
                  {() =>
                    rt ? (
                      <div className="grid c2">
                        <div className="stack">
                          <strong>تقييمك</strong>
                          {rt.mine ? (
                            <>
                              <Stars value={rt.mine.stars} />
                              {rt.mine.comment ? <p>{rt.mine.comment}</p> : null}
                            </>
                          ) : rt.canRate ? (
                            <form className="form" onSubmit={rate}>
                              <StarsInput value={stars} onChange={setStars} />
                              <Field label="تعليق (اختياري)">
                                {(fid) => <textarea id={fid} className="textarea" value={comment} onChange={(e) => setComment(e.target.value)} />}
                              </Field>
                              <p className="hint">التقييم مرة واحدة لكل طرف ولا يمكن تعديله.</p>
                              <div>
                                <Button type="submit" busy={busy}>
                                  إرسال التقييم
                                </Button>
                              </div>
                            </form>
                          ) : (
                            <p className="muted">لا يمكنك التقييم الآن.</p>
                          )}
                        </div>
                        <div className="stack">
                          <strong>تقييم {other.name}</strong>
                          {rt.theirs ? (
                            <>
                              <Stars value={rt.theirs.stars} />
                              {rt.theirs.comment ? <p>{rt.theirs.comment}</p> : null}
                            </>
                          ) : (
                            <p className="muted">لم يقيّمك بعد.</p>
                          )}
                        </div>
                      </div>
                    ) : null
                  }
                </Load>
              </Panel>
            ) : null}

            <Modal
              open={confirm !== null}
              title={confirm === "deliver" ? "تأكيد التسليم" : confirm === "confirm" ? "تأكيد الاستلام" : "إلغاء الاتفاقية"}
              onClose={() => setConfirm(null)}
              footer={
                <>
                  <Button
                    variant={confirm === "cancel" ? "danger" : "primary"}
                    busy={busy}
                    onClick={() =>
                      confirm === "deliver"
                        ? simple("deliver", "تم تسجيل التسليم")
                        : confirm === "confirm"
                          ? simple("confirm", "تم تأكيد الاستلام وانتقلت الساعات للمقدّم")
                          : simple("cancel", "تم إلغاء الاتفاقية")
                    }
                  >
                    تأكيد
                  </Button>
                  <Button variant="ghost" onClick={() => setConfirm(null)}>
                    تراجع
                  </Button>
                </>
              }
            >
              <p>
                {confirm === "deliver"
                  ? "سيُبلَّغ الطالب وتبدأ مهلة التأكيد التلقائي."
                  : confirm === "confirm"
                    ? `ستنتقل ${fmtHours(a.hours)} المحجوزة إلى المقدّم نهائياً.`
                    : "ستعود الساعات المحجوزة كاملة إلى الطالب."}
              </p>
            </Modal>

            <Modal
              open={disputeOpen}
              title="فتح نزاع"
              onClose={() => setDisputeOpen(false)}
              footer={
                <>
                  <Button variant="danger" busy={busy} onClick={() => (document.getElementById("dispute-form") as HTMLFormElement | null)?.requestSubmit()}>
                    فتح النزاع
                  </Button>
                  <Button variant="ghost" onClick={() => setDisputeOpen(false)}>
                    تراجع
                  </Button>
                </>
              }
            >
              <form id="dispute-form" className="form" onSubmit={openDispute}>
                <Field label="سبب الاعتراض" hint="من 10 إلى 1000 حرف. سيرد المقدّم ثم تحسم الإدارة.">
                  {(fid) => (
                    <textarea id={fid} className="textarea" required minLength={10} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} />
                  )}
                </Field>
              </form>
            </Modal>
          </>
        );
      }}
    </Load>
  );
}
