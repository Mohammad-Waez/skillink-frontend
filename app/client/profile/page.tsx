"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useAction, useAsync } from "@/lib/hooks";
import { fmtDate, SESSION_LABEL } from "@/lib/format";
import type { Profile, SessionType } from "@/lib/types";
import { Avatar, Badge, Button, Field, KV, Load, Notice, PageHeader, Panel } from "@/components/ui";

export default function ProfilePage() {
  const { refreshUser } = useAuth();
  const state = useAsync(() => api.get<Profile>("/users/me"), []);
  const { busy, run } = useAction();
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [pref, setPref] = useState<SessionType>("BOTH");

  const p = state.data;
  useEffect(() => {
    if (p) {
      setName(p.name);
      setLocation(p.location ?? "");
      setPref(p.sessionPreference);
    }
  }, [p]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const r = await run(
      () => api.patch<Profile>("/users/me", { name: name.trim(), location: location.trim() || undefined, sessionPreference: pref }),
      "تم حفظ الملف الشخصي",
    );
    if (r) {
      state.reload();
      refreshUser();
    }
  }

  async function upload(file: File) {
    const form = new FormData();
    form.append("avatar", file);
    const r = await run(() => api.upload<{ avatarUrl: string }>("/users/me/avatar", form), "تم تحديث الصورة");
    if (r) {
      state.reload();
      refreshUser();
    }
  }

  return (
    <>
      <PageHeader title="ملفي الشخصي" sub="الاسم والمكان والمهارات تظهر للآخرين عند تصفّح المقدّمين. البريد والجوال لا يظهران." />
      <Load state={state}>
        {(me) => (
          <>
            {!me.profileComplete ? (
              <Notice tone="warn">
                <span>ملفك غير مكتمل، ولا يمكنك إرسال طلبات قبل إكماله. تأكد من بياناتك ومن إضافة مهارة تقدّمها.</span>
                <Link className="btn ghost sm" href="/client/skills">
                  مهاراتي
                </Link>
              </Notice>
            ) : null}
            <div className="split">
              <Panel title="البيانات الأساسية">
                <form className="form" onSubmit={save}>
                  <div className="row-flex">
                    <Avatar name={me.name} src={me.avatarUrl} size={72} />
                    <div className="stack">
                      <input
                        ref={fileRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr"
                        aria-label="اختيار صورة"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) upload(f);
                          e.target.value = "";
                        }}
                      />
                      <Button variant="ghost" small onClick={() => fileRef.current?.click()} busy={busy}>
                        تغيير الصورة
                      </Button>
                      <span className="hint">JPG أو PNG أو WEBP، حتى 2MB.</span>
                    </div>
                  </div>
                  <Field label="الاسم">{(id) => <input id={id} className="input" required value={name} onChange={(e) => setName(e.target.value)} />}</Field>
                  <div className="form-row">
                    <Field label="المدينة / المكان">{(id) => <input id={id} className="input" value={location} onChange={(e) => setLocation(e.target.value)} />}</Field>
                    <Field label="نوع الجلسات المفضّل">
                      {(id) => (
                        <select id={id} className="select" value={pref} onChange={(e) => setPref(e.target.value as SessionType)}>
                          {(Object.keys(SESSION_LABEL) as SessionType[]).map((k) => (
                            <option key={k} value={k}>
                              {SESSION_LABEL[k]}
                            </option>
                          ))}
                        </select>
                      )}
                    </Field>
                  </div>
                  <Field label="البريد الإلكتروني">{(id) => <input id={id} className="input" dir="ltr" value={me.email} disabled />}</Field>
                  <Field label="رقم الجوال" hint="لا يمكن تعديل رقم الجوال.">
                    {(id) => <input id={id} className="input" dir="ltr" value={me.phone} disabled />}
                  </Field>
                  <div>
                    <Button type="submit" busy={busy}>
                      حفظ التعديلات
                    </Button>
                  </div>
                </form>
              </Panel>

              <div className="stack">
                <Panel title="الحساب">
                  <dl>
                    <KV label="العضوية">{me.isPremium ? <Badge tone="ok">مميزة حتى {fmtDate(me.untilPremium)}</Badge> : <Badge>عادية</Badge>}</KV>
                    <KV label="اكتمال الملف">{me.profileComplete ? <Badge tone="ok">مكتمل</Badge> : <Badge tone="warn">غير مكتمل</Badge>}</KV>
                    <KV label="الشركة">{me.company?.name ?? "—"}</KV>
                    <KV label="انضممت">{fmtDate(me.createdAt)}</KV>
                  </dl>
                </Panel>
                <Panel title="الشارات">
                  <div className="row-flex">
                    <Badge tone={me.badges.verified ? "ok" : "mute"}>موثّق</Badge>
                    <Badge tone={me.badges.trusted ? "ok" : "mute"}>موثوق</Badge>
                    <Badge tone={me.badges.expert ? "ok" : "mute"}>خبير</Badge>
                  </div>
                  <dl>
                    <KV label="خدمات مكتملة">
                      <span className="num">{me.badges.progress.completedAsProvider}</span>
                    </KV>
                    <KV label="ساعات مكتسبة">
                      <span className="num">{me.badges.progress.hoursEarned}</span>
                    </KV>
                    <KV label="متوسط تقييمك">
                      <span className="num">{me.badges.progress.providerRatingAverage ?? "—"}</span>
                    </KV>
                  </dl>
                </Panel>
              </div>
            </div>
          </>
        )}
      </Load>
    </>
  );
}
