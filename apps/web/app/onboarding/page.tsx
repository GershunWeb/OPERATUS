"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Building2, CheckCircle2, MessageSquareText, PlugZap, ShieldCheck, UsersRound } from "lucide-react";
import { loadWorkspace, saveWorkspace, type OnboardingState, type WorkspaceState } from "@/lib/workspace";

const steps: Array<{
  key: keyof Omit<OnboardingState, "completedAt">;
  title: string;
  description: string;
  action: string;
  href?: string;
}> = [
  {
    key: "businessProfile",
    title: "Проверить профиль бизнеса",
    description: "Название, валюта и стартовые финансы нужны, чтобы панель показывала корректную картину с первого дня.",
    action: "Подтвердить профиль"
  },
  {
    key: "integrations",
    title: "Подключить каналы и сервисы",
    description: "Без интеграций оператор не видит сообщения, счета, CRM и документы. Подключённые сервисы появятся на главной панели.",
    action: "Открыть интеграции",
    href: "/integrations"
  },
  {
    key: "approvals",
    title: "Настроить правила согласования",
    description: "Это защита от рискованных действий: закупок, массовых сообщений, счетов и финансовых операций без владельца.",
    action: "Включить правила"
  },
  {
    key: "team",
    title: "Добавить команду",
    description: "Роли определяют, кто может видеть финансы, подключать интеграции, отвечать клиентам и согласовывать действия.",
    action: "Открыть команду",
    href: "/settings"
  }
];

export default function OnboardingPage() {
  const [workspace, setWorkspace] = useState<WorkspaceState | null>(null);

  useEffect(() => {
    const current = loadWorkspace();
    if (!current) return;
    const synced = {
      ...current,
      onboarding: {
        ...current.onboarding,
        integrations: current.connectedIntegrations.length > 0 || current.onboarding.integrations,
        team: current.team.length > 0 || current.onboarding.team
      }
    };
    setWorkspace(synced);
    if (JSON.stringify(synced.onboarding) !== JSON.stringify(current.onboarding)) {
      saveWorkspace(synced);
    }
  }, []);

  const progress = useMemo(() => {
    if (!workspace) return 0;
    const done = steps.filter((step) => workspace.onboarding[step.key]).length;
    return Math.round((done / steps.length) * 100);
  }, [workspace]);

  function completeStep(key: keyof Omit<OnboardingState, "completedAt">) {
    if (!workspace) return;
    const onboarding = { ...workspace.onboarding, [key]: true };
    const allDone = steps.every((step) => (step.key === key ? true : onboarding[step.key]));
    const completedAt = allDone ? new Date().toISOString() : workspace.onboarding.completedAt;
    const updated = {
      ...workspace,
      onboarding: completedAt ? { ...onboarding, completedAt } : onboarding
    };
    saveWorkspace(updated);
    setWorkspace(updated);
  }

  return (
    <main className="onboarding">
      <section className="onboarding-visual">
        <div className="brand">
          <img className="brand-logo" src="/operatus-logo.jpeg" alt="Operatus" />
          <span>Operatus</span>
        </div>
        <div>
          <p className="eyebrow">Онбординг</p>
          <h1>Настройте оператора перед реальной работой</h1>
          <p className="muted">
            Онбординг нужен, чтобы система не действовала вслепую: она понимает ваш бизнес, знает подключённые каналы, видит роли команды и соблюдает правила согласования.
          </p>
        </div>
        <div className="grid">
          {[
            ["Данные", "Проверяем профиль бизнеса и стартовые финансы"],
            ["Подключения", "Добавляем только нужные интеграции"],
            ["Контроль", "Включаем согласования для рискованных действий"]
          ].map(([title, text]) => (
            <div className="row" key={title}>
              <strong>{title}</strong>
              <span className="muted">{text}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="onboarding-form">
        <p className="eyebrow">Готовность к запуску</p>
        <h2>{workspace ? `${progress}% настроено` : "Сначала зарегистрируйтесь"}</h2>
        {!workspace ? (
          <div className="grid">
            <p className="muted">Онбординг привязан к аккаунту. Создайте бизнес, чтобы сохранить прогресс настройки.</p>
            <Link className="button primary" href="/register">
              Зарегистрироваться
              <ArrowRight size={17} />
            </Link>
          </div>
        ) : (
          <div className="grid">
            <div className="card" style={{ boxShadow: "none" }}>
              <div className="row">
                <span>
                  <Building2 size={17} /> {workspace.businessName}
                </span>
                <span className="status good">{progress}%</span>
              </div>
              <div className="row">
                <span>
                  <PlugZap size={17} /> Интеграции
                </span>
                <span className={workspace.connectedIntegrations.length > 0 ? "status good" : "status warn"}>
                  {workspace.connectedIntegrations.length}
                </span>
              </div>
              <div className="row">
                <span>
                  <UsersRound size={17} /> Участники команды
                </span>
                <span className={workspace.team.length > 0 ? "status good" : "status warn"}>{workspace.team.length}</span>
              </div>
            </div>

            <div className="list">
              {steps.map((step) => {
                const done = workspace.onboarding[step.key];
                return (
                  <article className="card" key={step.key} style={{ boxShadow: "none" }}>
                    <div className="row">
                      <div>
                        <strong>{step.title}</strong>
                        <p className="muted" style={{ margin: "6px 0 0" }}>
                          {step.description}
                        </p>
                      </div>
                      {done ? <CheckCircle2 color="var(--good)" /> : <ShieldCheck color="var(--warn)" />}
                    </div>
                    {step.href ? (
                      <Link className="button" href={step.href} style={{ marginTop: 12 }}>
                        {step.action}
                        <ArrowRight size={16} />
                      </Link>
                    ) : (
                      <button className="button primary" type="button" onClick={() => completeStep(step.key)} disabled={done} style={{ marginTop: 12 }}>
                        <MessageSquareText size={16} />
                        {done ? "Готово" : step.action}
                      </button>
                    )}
                  </article>
                );
              })}
            </div>

            {progress === 100 ? (
              <Link className="button primary" href="/dashboard">
                Перейти на главную панель
                <ArrowRight size={17} />
              </Link>
            ) : null}
          </div>
        )}
      </section>
    </main>
  );
}
