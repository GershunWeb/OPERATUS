"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Bell, Download, FileBarChart2, Info, PlugZap, ShieldCheck, X } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Toast } from "@/components/ui/toast";
import { hasOperationalData, loadWorkspace, saveWorkspace, type WorkspaceState } from "@/lib/workspace";

export default function DashboardPage() {
  const [notice, setNotice] = useState("");
  const [workspace, setWorkspace] = useState<WorkspaceState | null>(null);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [approvalModalOpen, setApprovalModalOpen] = useState(false);

  useEffect(() => {
    setWorkspace(loadWorkspace());
  }, []);

  const metrics = useMemo(() => {
    const data = workspace?.metrics;
    return [
      { label: "Выручка под контролем", value: `${Math.round((data?.revenueCents ?? 0) / 100).toLocaleString("ru-RU")} ₽`, delta: "сейчас" },
      { label: "Прибыль", value: `${Math.round((data?.profitCents ?? 0) / 100).toLocaleString("ru-RU")} ₽`, delta: "стартовая" },
      { label: "Расходы", value: `${Math.round((data?.expensesCents ?? 0) / 100).toLocaleString("ru-RU")} ₽`, delta: "закупки" },
      { label: "Открытые счета", value: String(data?.openInvoices ?? 0), delta: `${data?.overdueInvoices ?? 0} просрочено` },
      { label: "Интеграции", value: String(workspace?.integrations ?? 0), delta: "подключено" }
    ];
  }, [workspace]);

  const operatorActivity =
    workspace?.connectedIntegrations.map((name) => ({
      name,
      channel: "Интеграция",
      text: `Подключение активно. Оператор сможет обрабатывать события из ${name}.`
    })) ?? [];
  const riskQueue =
    workspace?.approvals.map((approval) => ({
      title: approval,
      status: "Ожидает согласования",
      priority: "Высокий"
    })) ?? [];

  function notify(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2600);
  }

  function reviewApprovals() {
    if (!workspace) {
      notify("Сначала зарегистрируйтесь, чтобы появилась очередь согласований.");
      return;
    }
    setApprovalModalOpen(true);
  }

  function approveItem(item: string) {
    if (!workspace) return;
    const amountFromApproval = Number(item.match(/([\d\s]+)\s*₽/)?.[1]?.replace(/\s/g, "") ?? 0);
    const amountCents = Number.isFinite(amountFromApproval) ? Math.round(amountFromApproval * 100) : 0;
    let updated: WorkspaceState = { ...workspace, approvals: workspace.approvals.filter((approval) => approval !== item) };
    let message = "Согласование обработано.";

    if (item.startsWith("Счёт")) {
      const invoice = workspace.invoices.find((candidate) => item.includes(candidate.customerName) && candidate.status !== "Оплачен");
      if (invoice) {
        const wasOverdue = new Date(invoice.dueDate) < new Date();
        updated = {
          ...updated,
          invoices: workspace.invoices.map((candidate) => (candidate.id === invoice.id ? { ...candidate, status: "Оплачен" as const } : candidate)),
          metrics: {
            ...workspace.metrics,
            openInvoices: Math.max(0, workspace.metrics.openInvoices - 1),
            overdueInvoices: wasOverdue ? Math.max(0, workspace.metrics.overdueInvoices - 1) : workspace.metrics.overdueInvoices,
            revenueCents: workspace.metrics.revenueCents + Math.round(invoice.amountRub * 100),
            profitCents: workspace.metrics.profitCents + Math.round(invoice.amountRub * 100)
          }
        };
        message = "Счёт согласован и отмечен как оплаченный.";
      }
    }

    if (item.startsWith("Закупка")) {
      const purchase = workspace.purchases.find((candidate) => item.includes(candidate.itemName) && candidate.status !== "Оплачено" && candidate.status !== "Получено");
      if (purchase) {
        const expenseCents = amountCents || Math.round(purchase.amountRub * 100);
        updated = {
          ...updated,
          purchases: workspace.purchases.map((candidate) =>
            candidate.id === purchase.id
              ? {
                  ...candidate,
                  status: "Оплачено" as const,
                  paidAt: new Date().toISOString()
                }
              : candidate
          ),
          metrics: {
            ...workspace.metrics,
            expensesCents: (workspace.metrics.expensesCents ?? 0) + expenseCents,
            profitCents: workspace.metrics.profitCents - expenseCents
          }
        };
        message = "Закупка согласована, оплата учтена как расход.";
      }
    }

    saveWorkspace(updated);
    setWorkspace(updated);
    notify(message);
  }

  const reportOptions = [
    { id: "finance", title: "Финансовый отчёт", description: "Выручка и прибыль из стартовых и будущих финансовых данных." },
    { id: "integrations", title: "Отчёт по интеграциям", description: "Какие сервисы подключены и готовы к работе оператора." },
    { id: "team", title: "Отчёт по команде", description: "Список участников, роли и описание доступов." },
    { id: "operations", title: "Операционный отчёт", description: "Сводка по счетам, согласованиям, интеграциям и активности." }
  ] as const;

  function reportHasData(type: (typeof reportOptions)[number]["id"], current: WorkspaceState) {
    if (type === "finance") return current.metrics.revenueCents > 0 || current.metrics.profitCents > 0 || current.metrics.expensesCents > 0;
    if (type === "integrations") return current.connectedIntegrations.length > 0;
    if (type === "team") return current.team.length > 0;
    return hasOperationalData(current);
  }

  function escapeHtml(value: string) {
    return value
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function formatRub(cents: number) {
    return `${Math.round(cents / 100).toLocaleString("ru-RU")} ₽`;
  }

  function renderRows(rows: Array<[string, string]>) {
    return rows
      .map(
        ([label, value]) => `
          <tr>
            <th>${escapeHtml(label)}</th>
            <td>${escapeHtml(value)}</td>
          </tr>`
      )
      .join("");
  }

  function buildReport(type: (typeof reportOptions)[number]["id"], current: WorkspaceState) {
    const title = reportOptions.find((option) => option.id === type)?.title ?? "Отчёт";
    const createdAt = new Date().toLocaleString("ru-RU");
    const summaryRows: Array<[string, string]> = [
      ["Бизнес", current.businessName],
      ["Владелец", current.userName],
      ["Дата формирования", createdAt],
      ["Тип отчёта", title]
    ];
    let body = "";
    if (type === "finance") {
      body = `
        <section>
          <h2>Финансовая сводка</h2>
          <div class="kpi-grid">
            <div class="kpi"><span>Выручка</span><strong>${formatRub(current.metrics.revenueCents)}</strong></div>
            <div class="kpi"><span>Прибыль</span><strong>${formatRub(current.metrics.profitCents)}</strong></div>
            <div class="kpi"><span>Расходы</span><strong>${formatRub(current.metrics.expensesCents)}</strong></div>
            <div class="kpi"><span>Открытые счета</span><strong>${current.metrics.openInvoices}</strong></div>
          </div>
          <p class="note">Расходы формируются из закупок, по которым подтверждена оплата.</p>
        </section>`;
    }
    if (type === "integrations") {
      body = `
        <section>
          <h2>Подключённые интеграции</h2>
          <table>
            <tbody>
              ${renderRows(current.connectedIntegrations.map((name, index) => [`Интеграция ${index + 1}`, name]))}
            </tbody>
          </table>
        </section>`;
    }
    if (type === "team") {
      body = `
        <section>
          <h2>Команда и роли</h2>
          <table>
            <thead><tr><th>Сотрудник</th><th>Роль</th><th>Описание доступа</th></tr></thead>
            <tbody>
              ${current.team
                .map(
                  (member) => `
                    <tr>
                      <td>${escapeHtml(member.fullName)}</td>
                      <td>${escapeHtml(member.role)}</td>
                      <td>${escapeHtml(member.description)}</td>
                    </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </section>`;
    }
    if (type === "operations") {
      body = `
        <section>
          <h2>Операционная сводка</h2>
          <table>
            <tbody>
              ${renderRows([
                ["Открытые счета", String(current.metrics.openInvoices)],
                ["Просроченные счета", String(current.metrics.overdueInvoices)],
                ["Всего счетов", String(current.invoices.length)],
                ["Закупки", String(current.purchases.length)],
                ["Интеграции", String(current.connectedIntegrations.length)],
                ["Согласования", String(current.approvals.length)],
                ["Отчёты в истории", String(current.reports.length)]
              ])}
            </tbody>
          </table>
        </section>`;
    }
    return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)} · Operatus</title>
  <style>
    :root { color-scheme: light; --ink: #111317; --muted: #68707d; --line: #e7e9ee; --panel: #ffffff; --soft: #f6f7f9; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: var(--ink); background: #f0f2f5; }
    .page { width: min(960px, calc(100% - 32px)); margin: 32px auto; background: var(--panel); border: 1px solid var(--line); border-radius: 18px; overflow: hidden; box-shadow: 0 24px 70px rgba(17, 19, 23, 0.10); }
    header { padding: 34px 38px; background: linear-gradient(135deg, #111317, #2f3742); color: white; }
    .brand { font-size: 13px; letter-spacing: .14em; text-transform: uppercase; opacity: .72; font-weight: 800; }
    h1 { margin: 12px 0 8px; font-size: 34px; line-height: 1.05; letter-spacing: 0; }
    .subtitle { margin: 0; color: rgba(255,255,255,.72); }
    main { padding: 34px 38px 42px; display: grid; gap: 26px; }
    section { border: 1px solid var(--line); border-radius: 14px; padding: 22px; background: var(--panel); }
    h2 { margin: 0 0 16px; font-size: 18px; }
    table { width: 100%; border-collapse: collapse; overflow: hidden; border-radius: 12px; }
    th, td { text-align: left; padding: 13px 14px; border-bottom: 1px solid var(--line); vertical-align: top; }
    th { width: 34%; color: var(--muted); font-weight: 700; background: var(--soft); }
    tr:last-child th, tr:last-child td { border-bottom: 0; }
    .kpi-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
    .kpi { border: 1px solid var(--line); border-radius: 14px; padding: 18px; background: var(--soft); }
    .kpi span { display: block; color: var(--muted); font-size: 13px; margin-bottom: 8px; }
    .kpi strong { font-size: 25px; }
    .note { margin: 16px 0 0; color: var(--muted); }
    footer { padding: 20px 38px; border-top: 1px solid var(--line); color: var(--muted); font-size: 13px; display: flex; justify-content: space-between; gap: 14px; }
    @media (max-width: 720px) { .page { width: 100%; margin: 0; border-radius: 0; } header, main, footer { padding-left: 20px; padding-right: 20px; } .kpi-grid { grid-template-columns: 1fr; } h1 { font-size: 28px; } footer { flex-direction: column; } }
  </style>
</head>
<body>
  <article class="page">
    <header>
      <div class="brand">Operatus AI Automation</div>
      <h1>${escapeHtml(title)}</h1>
      <p class="subtitle">Сформировано автоматически для ${escapeHtml(current.businessName)}</p>
    </header>
    <main>
      <section>
        <h2>Паспорт отчёта</h2>
        <table><tbody>${renderRows(summaryRows)}</tbody></table>
      </section>
      ${body}
    </main>
    <footer>
      <span>Operatus · автономный AI-оператор для бизнеса</span>
      <span>${escapeHtml(createdAt)}</span>
    </footer>
  </article>
</body>
</html>`;
  }

  function downloadReport(type: (typeof reportOptions)[number]["id"]) {
    if (!workspace) {
      notify("Сначала зарегистрируйтесь, чтобы создать рабочее пространство.");
      return;
    }
    if (!reportHasData(type, workspace)) {
      notify("Пока данных недостаточно для выбранного отчёта.");
      return;
    }
    const title = reportOptions.find((option) => option.id === type)?.title ?? "Отчёт";
    const content = buildReport(type, workspace);
    const blob = new Blob([content], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${title.toLowerCase().replaceAll(" ", "-")}-${new Date().toISOString().slice(0, 10)}.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    const updated = {
      ...workspace,
      reports: [`${title} от ${new Date().toLocaleDateString("ru-RU")}`, ...workspace.reports]
    };
    saveWorkspace(updated);
    setWorkspace(updated);
    setReportModalOpen(false);
    notify("Отчёт создан и скачан в браузере.");
  }

  return (
    <AppShell>
      <Toast message={notice} />
      <div className="topbar">
        <div>
          <p className="eyebrow">Центр управления</p>
          <h1>{workspace ? `Рабочая панель: ${workspace.businessName}` : "Сначала зарегистрируйте бизнес"}</h1>
          <p className="muted">
            {workspace
              ? "Панель показывает стартовые финансы из регистрации. Интеграции, диалоги и автоматизации появятся после подключения каналов."
              : "Без регистрации система не знает ваш бизнес, клиентов, счета и интеграции."}
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {!workspace ? (
            <Link className="button primary" href="/register">
              Зарегистрироваться
            </Link>
          ) : null}
          <button className="button primary" type="button" onClick={reviewApprovals}>
            <Bell size={17} />
            Провести согласования
          </button>
          <button className="button" type="button" onClick={() => setReportModalOpen(true)}>
            <FileBarChart2 size={17} />
            Создать отчёт
          </button>
        </div>
      </div>

      <section className="grid metrics">
        {metrics.map((metric) => (
          <article className="card" key={metric.label}>
            <p className="eyebrow">{metric.label}</p>
            <div className="metric-value">{metric.value}</div>
            <span className="status good">{metric.delta}</span>
          </article>
        ))}
      </section>

      <section className="grid two" style={{ marginTop: 16 }}>
        <article className="card">
          <h2>
            <Info size={18} /> Что такое открытые счета
          </h2>
          <p className="muted">
            Открытые счета — это счета, которые созданы и отправлены клиентам, но ещё не оплачены и не закрыты. В будущем они будут появляться после создания счёта вручную, из CRM или автоматически через ИИ-оператора.
          </p>
        </article>
        <article className="card">
          <h2>
            <ShieldCheck size={18} /> Как появится очередь рисков
          </h2>
          <p className="muted">
            Очередь рисков — это действия, которые нельзя выполнять без подтверждения владельца: крупные счета, закупки, массовые сообщения, списания или спорные ответы клиентам. Сейчас очередь пустая, пока нет таких действий.
          </p>
        </article>
      </section>

      <section className="grid two" style={{ marginTop: 16 }}>
        <article className="card">
          <h2>Активность оператора</h2>
          <div className="list">
            {operatorActivity.length === 0 ? (
              <p className="muted">Активных операторов пока нет. Они появятся только после подключения интеграций.</p>
            ) : null}
            {operatorActivity.map((activity) => (
              <div className="row" key={activity.name}>
                <div>
                  <strong>{activity.name}</strong>
                  <p className="muted" style={{ margin: "4px 0 0" }}>
                    {activity.channel} · {activity.text}
                  </p>
                </div>
                <PlugZap color="var(--accent)" size={20} />
              </div>
            ))}
          </div>
        </article>

        <article className="card list-card">
          <h2>Очередь рисков</h2>
          <div className="list scroll-panel">
            {riskQueue.length === 0 ? <p className="muted">Рисков пока нет. Они появятся только после действий, которым нужно согласование.</p> : null}
            {riskQueue.map((task) => (
              <div className="row" key={task.title}>
                <div>
                  <strong>{task.title}</strong>
                  <p className="muted" style={{ margin: "4px 0 0" }}>
                    {task.status} · {task.priority}
                  </p>
                </div>
                <ShieldCheck color="var(--warn)" />
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="grid two" style={{ marginTop: 16 }}>
        <article className="card">
          <h2>Финансовая аналитика</h2>
          <div className="row">
            <span className="muted">Учтённая выручка</span>
            <strong>{Math.round((workspace?.metrics.revenueCents ?? 0) / 100).toLocaleString("ru-RU")} ₽</strong>
          </div>
          <div className="row">
            <span className="muted">Оценочная прибыль</span>
            <strong>{Math.round((workspace?.metrics.profitCents ?? 0) / 100).toLocaleString("ru-RU")} ₽</strong>
          </div>
          <div className="row">
            <span className="muted">Расходы по закупкам</span>
            <strong>{Math.round((workspace?.metrics.expensesCents ?? 0) / 100).toLocaleString("ru-RU")} ₽</strong>
          </div>
          <p className="muted" style={{ margin: "12px 0 0" }}>
            Расход появляется, когда в закупке нажата кнопка «Оплачено».
          </p>
        </article>
        <article className="card">
          <h2>Политика автоматизации</h2>
          <p className="muted">Рискованные действия требуют согласования владельца. Ответы, обновления CRM и синхронизация таблиц выполняются автоматически с записью в аудит.</p>
          <button className="button primary" type="button" onClick={() => setReportModalOpen(true)}>
            <FileBarChart2 size={17} />
            Создать отчёт
          </button>
          <p className="muted" style={{ margin: "12px 0 0" }}>
            Создано отчётов: {workspace?.reports.length ?? 0}
          </p>
        </article>
      </section>
      {reportModalOpen ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <article className="card modal">
            <div className="row">
              <div>
                <p className="eyebrow">Создание отчёта</p>
                <h2 style={{ marginBottom: 0 }}>Какой отчёт нужен?</h2>
              </div>
              <button className="button" type="button" onClick={() => setReportModalOpen(false)} aria-label="Закрыть окно">
                <X size={17} />
              </button>
            </div>
            <div className="list modal-body" style={{ marginTop: 14 }}>
              {reportOptions.map((option) => (
                <div className="row" key={option.id}>
                  <div>
                    <strong>{option.title}</strong>
                    <p className="muted" style={{ margin: "4px 0 0" }}>
                      {option.description}
                    </p>
                  </div>
                  <button className="button primary" type="button" onClick={() => downloadReport(option.id)}>
                    <Download size={16} />
                    Скачать
                  </button>
                </div>
              ))}
            </div>
          </article>
        </div>
      ) : null}
      {approvalModalOpen ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <article className="card modal">
            <div className="row">
              <div>
                <p className="eyebrow">Согласования</p>
                <h2 style={{ marginBottom: 0 }}>Очередь действий</h2>
              </div>
              <button className="button" type="button" onClick={() => setApprovalModalOpen(false)} aria-label="Закрыть окно">
                <X size={17} />
              </button>
            </div>
            {workspace?.approvals.length ? (
              <div className="list modal-body" style={{ marginTop: 14 }}>
                {workspace.approvals.map((approval) => (
                  <div className="row" key={approval}>
                    <div>
                      <strong>{approval}</strong>
                      <p className="muted" style={{ margin: "4px 0 0" }}>
                        Требует подтверждения владельца.
                      </p>
                    </div>
                    <button className="button primary" type="button" onClick={() => approveItem(approval)}>
                      Подтвердить
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid" style={{ marginTop: 14 }}>
                <p className="muted">Данных для согласований пока нет. Это нормально для нового аккаунта.</p>
                <div className="card" style={{ boxShadow: "none" }}>
                  <h2>Что нужно сделать, чтобы согласования появились</h2>
                  <div className="list">
                    <div className="row">
                      <span>Подключите интеграции: Telegram, WhatsApp, CRM, банк или таблицы.</span>
                      <PlugZap size={17} color="var(--accent)" />
                    </div>
                    <div className="row">
                      <span>Создайте реальные счета, закупки, платежи или задачи для ИИ-оператора.</span>
                      <FileBarChart2 size={17} color="var(--accent)" />
                    </div>
                    <div className="row">
                      <span>Включите правила в онбординге: какие действия требуют владельца.</span>
                      <ShieldCheck size={17} color="var(--accent)" />
                    </div>
                  </div>
                </div>
                <Link className="button primary" href="/integrations">
                  Перейти к интеграциям
                </Link>
              </div>
            )}
          </article>
        </div>
      ) : null}
    </AppShell>
  );
}
