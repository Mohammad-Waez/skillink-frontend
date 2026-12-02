"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { useAsync } from "@/lib/hooks";
import { homeFor, ROLE_LABEL } from "@/lib/format";
import type { Paged, PlatformStats, Role, ServiceRequest } from "@/lib/types";
import { Avatar, Spinner } from "./ui";

interface NavItem {
  href: string;
  label: string;
  exact?: boolean;
  badge?: "requests" | "disputes";
}

const NAV: Record<Role, NavItem[]> = {
  USER: [
    { href: "/client", label: "لوحتي", exact: true },
    { href: "/client/discover", label: "اكتشف مقدّمين" },
    { href: "/client/requests", label: "الطلبات", badge: "requests" },
    { href: "/client/agreements", label: "الاتفاقيات" },
    { href: "/client/disputes", label: "النزاعات" },
    { href: "/client/wallet", label: "الساعات والدفع" },
    { href: "/client/skills", label: "مهاراتي" },
    { href: "/client/profile", label: "ملفي الشخصي" },
  ],
  COMPANY: [
    { href: "/company", label: "نظرة عامة", exact: true },
    { href: "/company/employees", label: "الموظفون" },
  ],
  ADMIN: [
    { href: "/admin", label: "الإحصائيات", exact: true },
    { href: "/admin/disputes", label: "النزاعات", badge: "disputes" },
    { href: "/admin/companies", label: "الشركات" },
    { href: "/admin/users", label: "المستخدمون" },
    { href: "/admin/categories", label: "التصنيفات" },
    { href: "/admin/settings", label: "الإعدادات" },
  ],
};

function Brand() {
  return (
    <div className="brand">
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden>
        <circle cx="14" cy="14" r="11" fill="none" stroke="#f0a22e" strokeWidth="3.5" />
        <path d="M14 7.5V14l4 2.5" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Skillink
    </div>
  );
}

function useBadges(role: Role, pathname: string, enabled: boolean) {
  const requests = useAsync(
    () => (enabled && role === "USER" ? api.get<Paged<ServiceRequest>>("/requests/received", { status: "PENDING", limit: 1 }) : Promise.resolve(null)),
    [role, pathname, enabled],
  );
  const disputes = useAsync(
    () => (enabled && role === "ADMIN" ? api.get<PlatformStats>("/admin/stats") : Promise.resolve(null)),
    [role, pathname, enabled],
  );
  return {
    requests: requests.data?.meta.total ?? 0,
    disputes: disputes.data?.openDisputes ?? 0,
  };
}

export function Shell({ role, children }: { role: Role; children: ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const badges = useBadges(role, pathname, !loading && !!user && user.role === role);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    } else if (user.role !== role) {
      router.replace(homeFor(user.role));
    }
  }, [loading, user, role, router, pathname]);

  if (loading || !user || user.role !== role) {
    return (
      <div className="fullscreen">
        <Spinner />
      </div>
    );
  }

  const items = NAV[role];
  return (
    <div className="app">
      <aside className="sidebar">
        <Brand />
        <div className="me">
          <Avatar name={user.name} src={user.avatarUrl} size={40} />
          <div className="me-text">
            <div className="name">{user.name}</div>
            <div className="role">{ROLE_LABEL[user.role]}</div>
            {role === "USER" ? (
              <div className="hours-chip">
                <span className="num">{user.hoursAvailable}</span> ساعة متاحة
              </div>
            ) : null}
          </div>
        </div>
        <nav className="nav" aria-label="القائمة الرئيسية">
          {items.map((it) => {
            const active = it.exact ? pathname === it.href : pathname.startsWith(it.href);
            const count = it.badge ? badges[it.badge] : 0;
            return (
              <Link key={it.href} href={it.href} aria-current={active ? "page" : undefined}>
                {it.label}
                {count > 0 ? <span className="count num">{count}</span> : null}
              </Link>
            );
          })}
        </nav>
        <button
          type="button"
          className="logout"
          onClick={async () => {
            await logout();
            router.replace("/login");
          }}
        >
          تسجيل الخروج
        </button>
      </aside>
      <main className="main">
        <div className="page">{children}</div>
      </main>
    </div>
  );
}
