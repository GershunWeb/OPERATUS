"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { ArrowRight, Building2, LockKeyhole, UserRoundPlus } from "lucide-react";
import { createWorkspace, parseRubAmount, saveWorkspace, startSession } from "@/lib/workspace";

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState("");

  function getClientContext() {
    return {
      userAgent: navigator.userAgent,
      platform: navigator.platform,
      vendor: navigator.vendor,
      language: navigator.language,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      region: `${navigator.language}; ${Intl.DateTimeFormat().resolvedOptions().timeZone}`,
      screen: `${window.screen.width}x${window.screen.height}`
    };
  }

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const userName = String(form.get("userName") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();
    const businessName = String(form.get("businessName") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const revenueRub = parseRubAmount(form.get("revenueRub"));
    const profitRub = parseRubAmount(form.get("profitRub"));

    if (!userName || !email || !businessName || password.length < 8) {
      setError("Заполните все поля. Пароль должен быть не короче 8 символов.");
      return;
    }
    if (Number.isNaN(revenueRub) || Number.isNaN(profitRub) || revenueRub < 0 || profitRub < 0) {
      setError("Выручка и прибыль должны быть положительными числами или нулём.");
      return;
    }
    if (profitRub > revenueRub) {
      setError("Прибыль не может быть больше выручки.");
      return;
    }

    const workspace = createWorkspace({ userName, email, businessName, password, revenueRub, profitRub });
    saveWorkspace(workspace);
    startSession(email);
    try {
      await fetch("/api/users/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspace, client: getClientContext() })
      });
    } catch {
      setError("Аккаунт создан в браузере, но запись в JSON не сохранилась. Проверьте dev-сервер.");
      return;
    }
    router.push("/dashboard");
  }

  return (
    <main className="onboarding">
      <section className="onboarding-visual">
        <div className="brand">
          <img className="brand-logo" src="/operatus-logo.jpeg" alt="Operatus" />
          <span>Operatus</span>
        </div>
        <div>
          <p className="eyebrow">Новый аккаунт</p>
          <h1>Сначала зарегистрируйте бизнес</h1>
          <p className="muted">Укажите текущую выручку и прибыль, чтобы панель сразу показывала стартовые цифры. Новые операции дальше будут менять эти показатели.</p>
        </div>
        <div className="grid">
          {[
            ["Стартовые финансы", "Выручка, расходы и прибыль попадут в панель"],
            ["Безопасный старт", "ИИ не действует без правил и интеграций"],
            ["Мультибизнес", "Позже можно добавить несколько компаний"]
          ].map(([title, text]) => (
            <div className="row" key={title}>
              <strong>{title}</strong>
              <span className="muted">{text}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="onboarding-form">
        <p className="eyebrow">Регистрация</p>
        <h2>Создать аккаунт</h2>
        <form className="grid" onSubmit={register}>
          <input className="input" name="userName" placeholder="Ваше имя" />
          <input className="input" name="email" placeholder="Эл. почта" type="email" />
          <input className="input" name="businessName" placeholder="Название бизнеса" />
          <input className="input" name="password" placeholder="Пароль" type="password" />
          <input className="input" name="revenueRub" placeholder="Текущая выручка, ₽" inputMode="decimal" />
          <input className="input" name="profitRub" placeholder="Текущая прибыль, ₽" inputMode="decimal" />
          {error ? <p className="status warn">{error}</p> : null}
          <button className="button primary" type="submit">
            <UserRoundPlus size={17} />
            Зарегистрироваться
            <ArrowRight size={17} />
          </button>
          <div className="row">
            <span className="muted">
              <LockKeyhole size={15} /> Уже есть аккаунт?
            </span>
            <Link className="button" href="/login">
              Войти
            </Link>
          </div>
          <p className="muted" style={{ margin: 0 }}>
            <Building2 size={15} /> Это локальная dev-регистрация. Следующий шаг — подключить её к backend JWT.
          </p>
        </form>
      </section>
    </main>
  );
}
