"use client";

import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api";
import { useAction, useAsync } from "@/lib/hooks";
import { AGREEMENT_STATUS, COMPANY_STATUS, fmtMoney, lookup, PAYMENT_LABEL } from "@/lib/format";
import type { PlatformStats } from "@/lib/types";
import { Button, Load, Notice, PageHeader, Panel, Stat } from "@/components/ui";

interface TasksResult {
  skipped: boolean;
  expiredRequests: number;
  autoConfirmed: number;
  companiesGranted: number;
}

export default function AdminHome() {
  const stats = useAsync(() => api.get<PlatformStats>("/admin/stats"), []);
  const { busy, run } = useAction();
  const [result, setResult] = useState<TasksResult | null>(null);

  async function runTasks() {
    const r = await run(() => api.post<TasksResult>("/admin/tasks/run"), "تم تشغيل المهام المجدولة");
    if (r) {
      setResult(r);
      stats.reload();
    }
  }

  return (
    <>
      <PageHeader
        title="لوحة الأدمن"
        sub="إحصائيات المنصة (تُحدَّث كل 30 ثانية تقريباً)."
        actions={
          <Button variant="ghost" onClick={stats.reload}>
            تحديث
          </Button>
        }
      />
      <Load state={stats}>
        {(s) => (
          <>
            <div className="grid c4">
              <Stat label="مستخدمون فعّالون" value={<span className="num">{s.users.active}</span>} />
              <Stat label="مستخدمون معطّلون" value={<span className="num">{s.users.disabled}</span>} />
              <Stat label="اتفاقيات مكتملة" value={<span className="num">{s.completedAgreements}</span>} tone="ok" />
              <Stat label="نزاعات مفتوحة" value={<span className="num">{s.openDisputes}</span>} tone={s.openDisputes ? "danger" : undefined} />
            </div>

            {s.openDisputes > 0 ? (
              <Notice tone="warn">
                <span>
                  يوجد <span className="num">{s.openDisputes}</span> نزاع بانتظار قرارك.
                </span>
                <Link className="btn ghost sm" href="/admin/disputes">
                  فتح طابور النزاعات
                </Link>
              </Notice>
            ) : null}

            <div className="grid c3">
              <Panel title="الاتفاقيات">
                <dl>
                  {Object.entries(s.agreements).map(([k, v]) => (
                    <div className="kv" key={k}>
                      <dt>{lookup(AGREEMENT_STATUS, k).label}</dt>
                      <dd className="num">{v}</dd>
                    </div>
                  ))}
                  {Object.keys(s.agreements).length === 0 ? <p className="muted">لا توجد بيانات.</p> : null}
                </dl>
              </Panel>
              <Panel title="الشركات">
                <dl>
                  {Object.entries(s.companies).map(([k, v]) => (
                    <div className="kv" key={k}>
                      <dt>{lookup(COMPANY_STATUS, k).label}</dt>
                      <dd className="num">{v}</dd>
                    </div>
                  ))}
                  {Object.keys(s.companies).length === 0 ? <p className="muted">لا توجد بيانات.</p> : null}
                </dl>
                <Link href="/admin/companies">إدارة الشركات</Link>
              </Panel>
              <Panel title="المدفوعات">
                <dl>
                  {s.payments.byType.map((p) => (
                    <div className="kv" key={p.type}>
                      <dt>{PAYMENT_LABEL[p.type as keyof typeof PAYMENT_LABEL] ?? p.type}</dt>
                      <dd>
                        <span className="num">{p.count}</span> عملية · {fmtMoney(p.total)}
                      </dd>
                    </div>
                  ))}
                  <div className="kv">
                    <dt>
                      <strong>الإجمالي</strong>
                    </dt>
                    <dd>
                      <strong>{fmtMoney(s.payments.total)}</strong>
                    </dd>
                  </div>
                </dl>
              </Panel>
            </div>
          </>
        )}
      </Load>

      <Panel title="المهام المجدولة">
        <p className="muted">تُنفَّذ تلقائياً على الخادم. يمكنك تشغيلها الآن: إنهاء الطلبات المنتهية، التأكيد التلقائي للاستلام، ومنح ساعات الشركات.</p>
        <div className="row-flex">
          <Button onClick={runTasks} busy={busy}>
            تشغيل الآن
          </Button>
        </div>
        {result ? (
          <Notice tone={result.skipped ? "warn" : "ok"}>
            {result.skipped ? (
              "تم تخطي التشغيل (مهمة أخرى قيد التنفيذ)."
            ) : (
              <span>
                طلبات منتهية: <span className="num">{result.expiredRequests}</span> · تأكيد تلقائي: <span className="num">{result.autoConfirmed}</span> · شركات منحت ساعات: <span className="num">{result.companiesGranted}</span>
              </span>
            )}
          </Notice>
        ) : null}
      </Panel>
    </>
  );
}
