"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { errorMessage } from "@/lib/api";
import { homeFor } from "@/lib/format";
import { DEMO_ACCOUNTS } from "@/lib/demo-accounts";
import { AuthArt } from "@/components/auth-art";
import { Button, ErrorNote, Field } from "@/components/ui";

function LoginForm() {
  const { user, loading, login } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      const next = params.get("next");
      const home = homeFor(user.role);
      router.replace(next && next.startsWith(home) ? next : home);
    }
  }, [user, loading, router, params]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <div className="auth-card">
      <div>
        <h1>تسجيل الدخول</h1>
        <p className="muted">ادخل إلى حسابك كعميل أو شركة أو أدمن.</p>
      </div>
      <form className="form" onSubmit={submit}>
        <Field label="البريد الإلكتروني">
          {(id) => (
            <input id={id} className="input" type="email" dir="ltr" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          )}
        </Field>
        <Field label="كلمة المرور">
          {(id) => (
            <input id={id} className="input" type="password" dir="ltr" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          )}
        </Field>
        {error ? <ErrorNote message={error} /> : null}
        <Button type="submit" busy={busy}>
          دخول
        </Button>
      </form>
      <p className="muted">
        ليس لديك حساب؟ <Link href="/register">أنشئ حساباً</Link>
      </p>
      {process.env.NODE_ENV !== "production" ? (
        <div className="demo" aria-label="حسابات تجريبية">
          <span className="muted">حسابات تجريبية:</span>
          {DEMO_ACCOUNTS.map((a) => (
            <button
              key={a.email}
              type="button"
              onClick={() => {
                setEmail(a.email);
                setPassword(a.password);
              }}
            >
              {a.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="auth">
      <AuthArt title="ساعة منك، ساعة لك." text="قدّم ما تتقنه بالساعات، واستبدل ساعاتك بمهارات يقدّمها غيرك." />
      <div className="auth-form">
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
