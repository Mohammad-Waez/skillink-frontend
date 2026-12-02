"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { api, errorMessage } from "@/lib/api";
import { homeFor, SESSION_LABEL } from "@/lib/format";
import type { SessionType } from "@/lib/types";
import { AuthArt } from "@/components/auth-art";
import { Button, ErrorNote, Field, Notice, Segmented } from "@/components/ui";

type Kind = "user" | "company";

export default function RegisterPage() {
  const { user, loading, registerUser } = useAuth();
  const router = useRouter();
  const [kind, setKind] = useState<Kind>("user");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [companyDone, setCompanyDone] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [pref, setPref] = useState<SessionType>("BOTH");

  useEffect(() => {
    if (!loading && user) router.replace(homeFor(user.role));
  }, [user, loading, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (kind === "user") {
        await registerUser({ name: name.trim(), email: email.trim(), phone: phone.trim(), password, sessionPreference: pref });
      } else {
        const res = await api.post<{ message?: string }>(
          "/auth/register-company",
          { companyName: name.trim(), email: email.trim(), phone: phone.trim(), password },
          false,
        );
        setCompanyDone(res.message ?? "تم تسجيل الشركة وهي بانتظار موافقة الإدارة.");
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <AuthArt title="ابدأ بساعتين هدية." text="سجّل كعميل لتبدأ التبادل، أو كشركة لتمنح موظفيك ساعات شهرية." />
      <div className="auth-form">
        <div className="auth-card">
          <div>
            <h1>إنشاء حساب</h1>
            <p className="muted">اختر نوع الحساب ثم أكمل بياناتك.</p>
          </div>
          <Segmented
            label="نوع الحساب"
            value={kind}
            onChange={(k) => {
              setKind(k);
              setError(null);
              setCompanyDone(null);
            }}
            options={[
              { value: "user", label: "عميل" },
              { value: "company", label: "شركة" },
            ]}
          />
          {companyDone ? (
            <div className="stack">
              <Notice tone="ok">{companyDone}</Notice>
              <p className="muted">لا يمكنك الدخول قبل موافقة الأدمن على طلب الشركة.</p>
              <Link href="/login">العودة لتسجيل الدخول</Link>
            </div>
          ) : (
            <form className="form" onSubmit={submit}>
              <Field label={kind === "user" ? "الاسم" : "اسم الشركة"}>
                {(id) => <input id={id} className="input" required value={name} onChange={(e) => setName(e.target.value)} />}
              </Field>
              <div className="form-row">
                <Field label="البريد الإلكتروني">
                  {(id) => <input id={id} className="input" type="email" dir="ltr" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />}
                </Field>
                <Field label="رقم الجوال">
                  {(id) => <input id={id} className="input" type="tel" dir="ltr" required autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />}
                </Field>
              </div>
              <Field label="كلمة المرور" hint="8 أحرف على الأقل.">
                {(id) => <input id={id} className="input" type="password" dir="ltr" minLength={8} required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
              </Field>
              {kind === "user" ? (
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
              ) : null}
              {error ? <ErrorNote message={error} /> : null}
              <Button type="submit" busy={busy}>
                {kind === "user" ? "إنشاء الحساب" : "إرسال طلب التسجيل"}
              </Button>
            </form>
          )}
          <p className="muted">
            لديك حساب؟ <Link href="/login">سجّل الدخول</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
