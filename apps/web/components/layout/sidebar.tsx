"use client";

import Link from "next/link";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BarChart3, Bot, CreditCard, FileText, LogOut, Menu, Moon, Plug, Settings, ShoppingCart, Sun, Workflow, X } from "lucide-react";
import { endSession, loadWorkspace, type WorkspaceState } from "@/lib/workspace";

const items = [
  { href: "/dashboard", label: "Панель", icon: BarChart3 },
  { href: "/assistant", label: "ИИ-оператор", icon: Bot },
  { href: "/integrations", label: "Интеграции", icon: Plug },
  { href: "/invoices", label: "Счета", icon: FileText },
  { href: "/purchases", label: "Закупки", icon: ShoppingCart },
  { href: "/billing", label: "Оплата", icon: CreditCard },
  { href: "/settings", label: "Команда и роли", icon: Settings }
];

export function Sidebar() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [workspace, setWorkspace] = useState<WorkspaceState | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();

  useEffect(() => {
    setMounted(true);
    setWorkspace(loadWorkspace());
    const sync = () => setWorkspace(loadWorkspace());
    window.addEventListener("operatus-workspace", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("operatus-workspace", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const isDark = mounted && resolvedTheme === "dark";

  function logout() {
    endSession();
    router.push("/register");
  }

  const navigation = (
    <>
      <Link href="/dashboard" className="brand" aria-label="Панель Operatus">
        <img className="brand-logo" src="/operatus-logo.jpeg" alt="Operatus" />
        <span>Operatus</span>
      </Link>
      <nav className="nav">
        {items.map((item) => (
          <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)}>
            <item.icon size={17} />
            {item.label}
          </Link>
        ))}
        <Link href="/onboarding" onClick={() => setMobileOpen(false)}>
          <Workflow size={17} />
          Онбординг
        </Link>
        <button type="button" onClick={() => setTheme(isDark ? "light" : "dark")} aria-label="Переключить тему">
          {isDark ? <Sun size={17} /> : <Moon size={17} />}
          Тема
        </button>
        <button
          type="button"
          onClick={logout}
        >
          <LogOut size={17} />
          Выйти
        </button>
      </nav>
      <div className="card" style={{ marginTop: 24, boxShadow: "none" }}>
        <p className="eyebrow">Активный бизнес</p>
        <strong>{workspace?.businessName ?? "Бизнес не создан"}</strong>
        <p className="muted" style={{ margin: "8px 0 0" }}>
          {workspace ? "Новый аккаунт · 1 место · Россия" : "Зарегистрируйтесь для начала работы"}
        </p>
      </div>
    </>
  );

  return (
    <>
      <header className="mobile-header">
        <Link href="/dashboard" className="brand" aria-label="Панель Operatus">
          <img className="brand-logo" src="/operatus-logo.jpeg" alt="Operatus" />
          <span>Operatus</span>
        </Link>
        <button className="mobile-menu-button" type="button" onClick={() => setMobileOpen(true)} aria-label="Открыть меню">
          <Menu size={22} />
        </button>
      </header>
      <aside className="sidebar">{navigation}</aside>
      <div className={`mobile-menu ${mobileOpen ? "open" : ""}`} aria-hidden={!mobileOpen}>
        <button className="mobile-menu-backdrop" type="button" onClick={() => setMobileOpen(false)} aria-label="Закрыть меню" />
        <aside className="mobile-menu-panel">
          <div className="mobile-menu-top">
            <Link href="/dashboard" className="brand" onClick={() => setMobileOpen(false)}>
              <img className="brand-logo" src="/operatus-logo.jpeg" alt="Operatus" />
              <span>Operatus</span>
            </Link>
            <button className="mobile-menu-button" type="button" onClick={() => setMobileOpen(false)} aria-label="Закрыть меню">
              <X size={22} />
            </button>
          </div>
          {navigation}
        </aside>
      </div>
    </>
  );
}
