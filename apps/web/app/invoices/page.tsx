"use client";

import { FormEvent, useEffect, useState } from "react";
import { Bot, CheckCircle2, FileText, MessageCircle, Send } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Toast } from "@/components/ui/toast";
import { openPreparedMessage } from "@/lib/messaging";
import { loadWorkspace, parseRubAmount, saveWorkspace, type Invoice, type Messenger, type OperationMode, type WorkspaceState } from "@/lib/workspace";

export default function InvoicesPage() {
  const [workspace, setWorkspace] = useState<WorkspaceState | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setWorkspace(loadWorkspace());
  }, []);

  function sync(updated: WorkspaceState, message: string) {
    saveWorkspace(updated);
    setWorkspace(updated);
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2400);
  }

  function createInvoice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!workspace) {
      setError("Сначала зарегистрируйте аккаунт.");
      return;
    }
    const form = new FormData(event.currentTarget);
    const customerName = String(form.get("customerName") ?? "").trim();
    const customerPhone = String(form.get("customerPhone") ?? "").trim();
    const messenger = String(form.get("messenger") ?? "WhatsApp") as Messenger;
    const mode = String(form.get("mode") ?? "Ручной") as OperationMode;
    const amountRub = parseRubAmount(form.get("amountRub"));
    const dueDate = String(form.get("dueDate") ?? "");
    const description = String(form.get("description") ?? "").trim();
    if (!customerName || !customerPhone || !description || !dueDate || amountRub <= 0 || Number.isNaN(amountRub)) {
      setError("Заполните клиента, телефон, сумму, срок и описание.");
      return;
    }
    const invoice: Invoice = {
      id: crypto.randomUUID(),
      customerName,
      customerPhone,
      messenger,
      mode,
      amountRub,
      dueDate,
      description,
      status: "Отправлен",
      createdAt: new Date().toISOString()
    };
    const approvals = amountRub >= 100000 ? [`Счёт ${customerName} на ${amountRub.toLocaleString("ru-RU")} ₽ требует согласования`, ...workspace.approvals] : workspace.approvals;
    const updated = {
      ...workspace,
      invoices: [invoice, ...workspace.invoices],
      approvals,
      metrics: {
        ...workspace.metrics,
        openInvoices: workspace.metrics.openInvoices + 1,
        overdueInvoices: new Date(dueDate) < new Date() ? workspace.metrics.overdueInvoices + 1 : workspace.metrics.overdueInvoices
      }
    };
    setError("");
    event.currentTarget.reset();
    if (mode === "ИИ") {
      sync(updated, "Счёт создан. ИИ-контроль оплат пока в разработке.");
      return;
    }
    sync(updated, amountRub >= 100000 ? "Счёт создан и отправлен в согласования." : "Счёт создан.");
  }

  function markPaid(invoice: Invoice) {
    if (!workspace || invoice.status === "Оплачен") return;
    const updatedInvoices = workspace.invoices.map((item) => (item.id === invoice.id ? { ...item, status: "Оплачен" as const } : item));
    const wasOverdue = new Date(invoice.dueDate) < new Date();
    const updated = {
      ...workspace,
      invoices: updatedInvoices,
      metrics: {
        ...workspace.metrics,
        openInvoices: Math.max(0, workspace.metrics.openInvoices - 1),
        overdueInvoices: wasOverdue ? Math.max(0, workspace.metrics.overdueInvoices - 1) : workspace.metrics.overdueInvoices,
        revenueCents: workspace.metrics.revenueCents + Math.round(invoice.amountRub * 100),
        profitCents: workspace.metrics.profitCents + Math.round(invoice.amountRub * 100)
      }
    };
    sync(updated, "Счёт отмечен как оплаченный.");
  }

  function sendReminder(invoice: Invoice) {
    if (!workspace) return;
    if (!invoice.customerPhone) {
      setError("У этого счёта нет телефона клиента.");
      return;
    }
    const message = [
      `Здравствуйте, ${invoice.customerName}.`,
      `Напоминаем об оплате счёта на ${invoice.amountRub.toLocaleString("ru-RU")} ₽.`,
      `Назначение: ${invoice.description}.`,
      `Срок оплаты: ${new Date(invoice.dueDate).toLocaleDateString("ru-RU")}.`
    ].join("\n");
    openPreparedMessage(invoice.messenger, invoice.customerPhone, message);
    const updated = {
      ...workspace,
      invoices: workspace.invoices.map((item) => (item.id === invoice.id ? { ...item, reminderSentAt: new Date().toISOString() } : item))
    };
    setError("");
    sync(updated, invoice.messenger === "Telegram" ? "Открыли Telegram. Текст напоминания скопирован, вставьте его в чат." : `Открыли ${invoice.messenger} с готовым напоминанием.`);
  }

  return (
    <AppShell>
      <Toast message={notice} />
      <div className="topbar">
        <div>
          <p className="eyebrow">Счета</p>
          <h1>Создание и контроль счетов</h1>
          <p className="muted">Созданные счета появляются на главной панели в метрике «Открытые счета». Крупные счета отправляются в очередь рисков.</p>
        </div>
      </div>

      <section className="grid two">
        <article className="card">
          <h2>Новый счёт</h2>
          <form className="grid" onSubmit={createInvoice}>
            <input className="input" name="customerName" placeholder="Клиент" />
            <input className="input" name="customerPhone" placeholder="Телефон клиента" inputMode="tel" />
            <select className="input" name="messenger" defaultValue="WhatsApp">
              <option>WhatsApp</option>
              <option>Telegram</option>
              <option>SMS</option>
            </select>
            <select className="input" name="mode" defaultValue="Ручной">
              <option value="Ручной">Ручной режим</option>
              <option value="ИИ">ИИ сам следит за оплатой — в разработке</option>
            </select>
            <input className="input" name="amountRub" placeholder="Сумма, ₽" inputMode="decimal" />
            <input className="input" name="dueDate" type="date" />
            <textarea className="textarea" name="description" placeholder="За что выставляется счёт" />
            <p className="status">
              <Bot size={14} />
              Автозакрытие счетов по банковским поступлениям появится после подключения банка.
            </p>
            {error ? <p className="status warn">{error}</p> : null}
            <button className="button primary" type="submit">
              <Send size={17} />
              Создать счёт
            </button>
          </form>
        </article>

        <article className="card list-card">
          <h2>Список счетов</h2>
          {!workspace?.invoices.length ? (
            <p className="muted">Счетов пока нет. Создайте первый счёт слева.</p>
          ) : (
            <div className="list scroll-panel">
              {workspace.invoices.map((invoice) => (
                <div className="row" key={invoice.id}>
                  <div>
                    <strong>{invoice.customerName}</strong>
                    <p className="muted" style={{ margin: "4px 0 0" }}>
                      {invoice.amountRub.toLocaleString("ru-RU")} ₽ · до {new Date(invoice.dueDate).toLocaleDateString("ru-RU")} · {invoice.status}
                    </p>
                    <p className="muted" style={{ margin: "4px 0 0" }}>
                      {invoice.customerPhone || "телефон не указан"} · {invoice.messenger} · {invoice.mode === "ИИ" ? "ИИ в разработке" : "ручной режим"}
                    </p>
                    {invoice.reminderSentAt ? (
                      <p className="status good" style={{ marginTop: 8 }}>
                        Напоминание подготовлено {new Date(invoice.reminderSentAt).toLocaleDateString("ru-RU")}
                      </p>
                    ) : null}
                  </div>
                  <div className="row-actions">
                    {invoice.status === "Оплачен" ? (
                      <CheckCircle2 color="var(--good)" />
                    ) : (
                      <>
                        <button className="button" type="button" onClick={() => sendReminder(invoice)}>
                          <MessageCircle size={16} />
                          Напомнить
                        </button>
                        <button className="button" type="button" onClick={() => markPaid(invoice)}>
                          <FileText size={16} />
                          Оплачен
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>
      </section>
    </AppShell>
  );
}
