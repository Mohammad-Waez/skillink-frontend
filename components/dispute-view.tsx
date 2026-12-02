"use client";

import Link from "next/link";
import { DECISION_LABEL, DISPUTE_STATUS, fmtDateTime, fmtHours, lookup } from "@/lib/format";
import type { Dispute } from "@/lib/types";
import { Badge, KV, Panel } from "./ui";

/** عرض تفاصيل النزاع (مشترك بين العميل والأدمن) */
export function DisputeView({ d, agreementHref }: { d: Dispute; agreementHref?: string }) {
  const st = lookup(DISPUTE_STATUS, d.status);
  return (
    <>
      <Panel title="الاتفاقية">
        <dl>
          <KV label="الحالة">
            <Badge tone={st.tone}>{st.label}</Badge>
          </KV>
          <KV label="الطلب">{d.agreement.request.description}</KV>
          <KV label="الطالب">{d.agreement.student.name}</KV>
          <KV label="المقدّم">{d.agreement.provider.name}</KV>
          <KV label="الساعات">{fmtHours(d.agreement.hours)}</KV>
          <KV label="سُلّمت في">{fmtDateTime(d.agreement.deliveredAt)}</KV>
          {agreementHref ? (
            <KV label="الاتفاقية">
              <Link href={agreementHref}>فتح الاتفاقية #{d.agreement.id}</Link>
            </KV>
          ) : null}
        </dl>
      </Panel>
      <div className="grid c2">
        <Panel title="اعتراض الطالب">
          <p className="quote">{d.reason}</p>
          <span className="muted">{fmtDateTime(d.createdAt)}</span>
        </Panel>
        <Panel title="رد المقدّم">
          {d.providerReply ? (
            <p className="quote">{d.providerReply}</p>
          ) : (
            <p className="muted">لم يرد بعد. المهلة حتى {fmtDateTime(d.replyDeadline)}.</p>
          )}
        </Panel>
      </div>
      {d.status === "RESOLVED" && d.decision ? (
        <Panel title="قرار الإدارة">
          <dl>
            <KV label="القرار">{DECISION_LABEL[d.decision]}</KV>
            <KV label="ساعات المقدّم">{fmtHours(d.providerHours ?? 0)}</KV>
            <KV label="ساعات الطالب (مستردة)">{fmtHours(d.agreement.hours - (d.providerHours ?? 0))}</KV>
            <KV label="تاريخ الحسم">{fmtDateTime(d.resolvedAt)}</KV>
          </dl>
        </Panel>
      ) : null}
    </>
  );
}
