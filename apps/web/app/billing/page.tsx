"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, CreditCard, ShieldCheck, Zap } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Toast } from "@/components/ui/toast";
import { loadWorkspace, saveWorkspace, type WorkspaceState } from "@/lib/workspace";

const plans = [
  {
    name: "Базовый" as const,
    price: "0 ₽",
    caption: "для старта и настройки",
    features: ["1 бизнес", "до 3 участников", "ручное подключение интеграций", "отчёты по доступным данным"]
  },
  {
    name: "Профессиональный" as const,
    price: "4 900 ₽",
    caption: "для регулярной автоматизации",
    features: ["несколько бизнесов", "до 20 участников", "автоматизации ИИ-оператора", "приоритетные очереди и расширенные отчёты"]
  }
];

export default function BillingPage() {
  const [workspace, setWorkspace] = useState<WorkspaceState | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setWorkspace(loadWorkspace());
  }, []);

  function selectPlan(plan: "Базовый" | "Профессиональный") {
    if (!workspace) {
      setNotice("Сначала зарегистрируйте аккаунт.");
      window.setTimeout(() => setNotice(""), 2400);
      return;
    }
    const updated = { ...workspace, subscriptionPlan: plan };
    saveWorkspace(updated);
    setWorkspace(updated);
    setNotice(`Тариф «${plan}» выбран.`);
    window.setTimeout(() => setNotice(""), 2400);
  }

  return (
    <AppShell>
      <Toast message={notice} />
      <div className="topbar">
        <div>
          <p className="eyebrow">Подписка</p>
          <h1>Выберите тариф</h1>
          <p className="muted">По умолчанию новый аккаунт начинает с тарифа «Базовый». Платёжная интеграция будет подключена следующим шагом через Stripe или банк.</p>
        </div>
        <span className="status good">
          <CreditCard size={15} />
          Текущий тариф: {workspace?.subscriptionPlan ?? "Базовый"}
        </span>
      </div>

      <section className="grid two">
        {plans.map((plan) => {
          const active = (workspace?.subscriptionPlan ?? "Базовый") === plan.name;
          return (
            <article className="card" key={plan.name}>
              <div className="row">
                <div>
                  <p className="eyebrow">{plan.caption}</p>
                  <h2>{plan.name}</h2>
                </div>
                {active ? <CheckCircle2 color="var(--good)" /> : <Zap color="var(--accent)" />}
              </div>
              <div className="metric-value">{plan.price}</div>
              <p className="muted">в месяц</p>
              <div className="list">
                {plan.features.map((feature) => (
                  <div className="row" key={feature}>
                    <span>{feature}</span>
                    <ShieldCheck size={17} color="var(--accent)" />
                  </div>
                ))}
              </div>
              <button className={active ? "button" : "button primary"} type="button" style={{ marginTop: 14 }} onClick={() => selectPlan(plan.name)} disabled={active}>
                {active ? "Текущий тариф" : "Выбрать тариф"}
              </button>
            </article>
          );
        })}
      </section>
    </AppShell>
  );
}
