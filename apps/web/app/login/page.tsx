"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { ArrowRight, LogIn } from "lucide-react";
import { loadWorkspace, startSession } from "@/lib/workspace";

export default function LoginPage() {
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

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const workspace = loadWorkspace();

    if (!workspace) {
      setError("Аккаунт ещё не зарегистрирован. Сначала создайте аккаунт.");
      return;
    }
    if (workspace.email !== email || workspace.password !== password) {
      setError("Неверная почта или пароль.");
      return;
    }
    startSession(email);
    try {
      await fetch("/api/users/login-event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, client: getClientContext() })
      });
    } catch {
      setError("Вход выполнен локально, но событие входа не записалось в JSON.");
      return;
    }
    router.push("/dashboard");
  }

  return (
    <main className="onboarding">
      <section className="onboarding-visual">
        <div className="brand">
          <span className="brand-mark" />
          <span>Operatus</span>
        </div>
        <div>
          <p className="eyebrow">Вход в аккаунт</p>
          <h1>Продолжите работу с уже созданным бизнесом</h1>
          <p className="muted">В dev-версии вход проверяет аккаунт, который вы ранее создали через регистрацию в этом браузере.</p>
        </div>
      </section>
      <section className="onboarding-form">
        <h2>Вход</h2>
        <form className="grid" onSubmit={login}>
          <input className="input" name="email" placeholder="Эл. почта" type="email" />
          <input className="input" name="password" placeholder="Пароль" type="password" />
          {error ? <p className="status warn">{error}</p> : null}
          <button className="button primary" type="submit">
            <LogIn size={17} />
            Войти
            <ArrowRight size={17} />
          </button>
          <div className="row">
            <span className="muted">Нет аккаунта?</span>
            <Link className="button" href="/register">
              Зарегистрироваться
            </Link>
          </div>
        </form>
      </section>
    </main>
  );
}
