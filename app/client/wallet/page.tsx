"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useAction, useAsync } from "@/lib/hooks";
import { fmtDate, fmtDateTime, fmtHours, fmtMoney, HOUR_TX_LABEL, PAYMENT_LABEL } from "@/lib/format";
import type { HourTx, HoursSummary, Paged, Payment, Prices } from "@/lib/types";
import { Badge, Button, Empty, Field, HoursDial, Load, Notice, PageHeader, Pagination, Panel, Segmented } from "@/components/ui";

type Tab = "tx" | "pay";

export default function WalletPage() {
  const { user, refreshUser } = useAuth();
  const hours = useAsync(() => api.get<HoursSummary>("/hours/me"), []);
  const prices = useAsync(() => api.get<Prices>("/payments/prices"), []);
  const { busy, run } = useAction();

  const [tab, setTab] = useState<Tab>("tx");
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [tab]);
  const txs = useAsync(() => (tab === "tx" ? api.get<Paged<HourTx>>("/hours/transactions", { page, limit: 10 }) : Promise.resolve(null)), [tab, page]);
  const pays = useAsync(() => (tab === "pay" ? api.get<Paged<Payment>>("/payments/me", { page, limit: 10 }) : Promise.resolve(null)), [tab, page]);

  const [qty, setQty] = useState("1");

  function reloadAll() {
    hours.reload();
    txs.reload();
    pays.reload();
    refreshUser();
  }

  async function buyHours(e: React.FormEvent) {
    e.preventDefault();
    const r = await run(() => api.post("/payments/hours", { hours: Number(qty) }), "تم شراء الساعات");
    if (r !== undefined) reloadAll();
  }

  async function buyPremium() {
    const r = await run(() => api.post("/payments/premium"), "تم تفعيل العضوية المميزة");
    if (r !== undefined) reloadAll();
  }

  const hourPrice = prices.data ? Number(prices.data.hourPrice) : 0;
  const qtyNum = Number(qty) || 0;
  const premiumActive = user?.untilPremium ? new Date(user.untilPremium).getTime() > Date.now() : false;

  return (
    <>
      <PageHeader title="الساعات والدفع" sub="الدفع في هذه النسخة محاكى، ولا يتم خصم مبالغ فعلية." />

      <div className="grid c2">
        <Panel>
          <Load state={hours}>
            {(h) => (
              <div className="hero-balance">
                <HoursDial total={h.total} reserved={h.reserved} available={h.available} />
                <div className="legend">
                  <span>المتاح: {fmtHours(h.available)}</span>
                  <span className="res">المحجوز: {fmtHours(h.reserved)}</span>
                  <span className="tot">الإجمالي: {fmtHours(h.total)}</span>
                </div>
              </div>
            )}
          </Load>
        </Panel>

        <div className="stack">
          <Panel title="شراء ساعات">
            <Load state={prices}>
              {(p) => (
                <form className="form" onSubmit={buyHours}>
                  <Field label="عدد الساعات" hint={`سعر الساعة ${fmtMoney(p.hourPrice)}. أعداد صحيحة من 1 إلى 100.`}>
                    {(id) => <input id={id} className="input" type="number" min={1} max={100} step={1} required value={qty} onChange={(e) => setQty(e.target.value)} />}
                  </Field>
                  <div className="row-flex between">
                    <strong>
                      الإجمالي: <span className="num">{qtyNum * hourPrice}</span> ر.س
                    </strong>
                    <Button type="submit" variant="amber" busy={busy}>
                      شراء
                    </Button>
                  </div>
                </form>
              )}
            </Load>
          </Panel>
          <Panel title="العضوية المميزة">
            <Load state={prices}>
              {(p) => (
                <div className="stack">
                  {premiumActive ? <Notice tone="ok">عضويتك المميزة سارية حتى {fmtDate(user?.untilPremium)}. التجديد المبكر يمدّد من تاريخ الانتهاء.</Notice> : null}
                  <p className="muted">
                    {fmtMoney(p.premiumPrice)} لمدة <span className="num">{p.premiumDays}</span> يوماً.
                  </p>
                  <div>
                    <Button onClick={buyPremium} busy={busy}>
                      {premiumActive ? "تجديد العضوية" : "اشترك الآن"}
                    </Button>
                  </div>
                </div>
              )}
            </Load>
          </Panel>
        </div>
      </div>

      <Segmented
        label="السجل"
        value={tab}
        onChange={setTab}
        options={[
          { value: "tx", label: "حركات الساعات" },
          { value: "pay", label: "المدفوعات" },
        ]}
      />
      <Panel flush>
        {tab === "tx" ? (
          <Load state={txs}>
            {(d) =>
              d === null ? null : d.items.length === 0 ? (
                <Empty title="لا توجد حركات بعد" />
              ) : (
                <>
                  <div className="table-wrap">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>النوع</th>
                          <th>الساعات</th>
                          <th>ملاحظة</th>
                          <th>التاريخ</th>
                        </tr>
                      </thead>
                      <tbody>
                        {d.items.map((t) => (
                          <tr key={t.id}>
                            <td>
                              <Badge tone={t.type === "RESERVE" ? "warn" : t.type === "TRANSFER" ? "info" : "ok"}>{HOUR_TX_LABEL[t.type] ?? t.type}</Badge>
                            </td>
                            <td className="num">{t.amount}</td>
                            <td>{t.note ?? "—"}</td>
                            <td>{fmtDateTime(t.createdAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <Pagination meta={d.meta} onPage={setPage} />
                </>
              )
            }
          </Load>
        ) : (
          <Load state={pays}>
            {(d) =>
              d === null ? null : d.items.length === 0 ? (
                <Empty title="لا توجد مدفوعات بعد" />
              ) : (
                <>
                  <div className="table-wrap">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>النوع</th>
                          <th>المبلغ</th>
                          <th>التاريخ</th>
                        </tr>
                      </thead>
                      <tbody>
                        {d.items.map((p) => (
                          <tr key={p.id}>
                            <td>{PAYMENT_LABEL[p.type] ?? p.type}</td>
                            <td className="num">{fmtMoney(p.amount)}</td>
                            <td>{fmtDateTime(p.createdAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <Pagination meta={d.meta} onPage={setPage} />
                </>
              )
            }
          </Load>
        )}
      </Panel>
    </>
  );
}
