"use client";

import { FormEvent, useEffect, useState } from "react";
import { Bot, CheckCircle2, CreditCard, MessageCircle, ShoppingCart } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Toast } from "@/components/ui/toast";
import { openPreparedMessage } from "@/lib/messaging";
import { loadWorkspace, parseRubAmount, saveWorkspace, type Messenger, type OperationMode, type Purchase, type WorkspaceState } from "@/lib/workspace";

export default function PurchasesPage() {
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

  function createPurchase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!workspace) {
      setError("Сначала зарегистрируйте аккаунт.");
      return;
    }
    const form = new FormData(event.currentTarget);
    const itemName = String(form.get("itemName") ?? "").trim();
    const supplier = String(form.get("supplier") ?? "").trim();
    const supplierPhone = String(form.get("supplierPhone") ?? "").trim();
    const messenger = String(form.get("messenger") ?? "WhatsApp") as Messenger;
    const mode = String(form.get("mode") ?? "Ручной") as OperationMode;
    const quantity = Number(form.get("quantity") ?? 0);
    const amountRub = parseRubAmount(form.get("amountRub"));
    const reason = String(form.get("reason") ?? "").trim();
    if (!itemName || !supplier || !supplierPhone || !reason || quantity <= 0 || amountRub <= 0 || Number.isNaN(quantity) || Number.isNaN(amountRub)) {
      setError("Заполните товар, поставщика, телефон, количество, сумму и причину.");
      return;
    }
    const createdAt = new Date().toISOString();
    const purchase: Purchase = {
      id: crypto.randomUUID(),
      itemName,
      supplier,
      supplierPhone,
      messenger,
      mode,
      quantity,
      amountRub,
      reason,
      status: "На согласовании",
      createdAt
    };
    if (mode === "Ручной") {
      purchase.messageSentAt = createdAt;
    }
    const approval = `Закупка: ${itemName}, ${quantity} шт., ${amountRub.toLocaleString("ru-RU")} ₽`;
    const updated = {
      ...workspace,
      purchases: [purchase, ...workspace.purchases],
      approvals: [approval, ...workspace.approvals]
    };
    setError("");
    event.currentTarget.reset();
    if (mode === "Ручной") {
      openPurchaseMessage(purchase);
      sync(updated, messenger === "Telegram" ? "Закупка создана. Открыли Telegram, текст сообщения скопирован." : `Закупка создана. Открыли ${messenger} с готовым сообщением поставщику.`);
      return;
    }
    sync(updated, "Закупка создана. ИИ-оператор для автоматической отправки пока в разработке.");
  }

  function markOrdered(purchase: Purchase) {
    if (!workspace) return;
    const updated = {
      ...workspace,
      purchases: workspace.purchases.map((item) => (item.id === purchase.id ? { ...item, status: "Заказано" as const } : item)),
      approvals: workspace.approvals.filter((approval) => !approval.includes(purchase.itemName))
    };
    sync(updated, "Закупка отмечена как заказанная.");
  }

  function markPaid(purchase: Purchase) {
    if (!workspace || purchase.status === "Оплачено" || purchase.status === "Получено") return;
    const amountCents = Math.round(purchase.amountRub * 100);
    const updated = {
      ...workspace,
      purchases: workspace.purchases.map((item) =>
        item.id === purchase.id
          ? {
              ...item,
              status: "Оплачено" as const,
              paidAt: new Date().toISOString()
            }
          : item
      ),
      approvals: workspace.approvals.filter((approval) => !approval.includes(purchase.itemName)),
      metrics: {
        ...workspace.metrics,
        expensesCents: (workspace.metrics.expensesCents ?? 0) + amountCents,
        profitCents: workspace.metrics.profitCents - amountCents
      }
    };
    sync(updated, "Оплата закупки учтена как расход.");
  }

  function openPurchaseMessage(purchase: Purchase) {
    const message = [
      `Здравствуйте, ${purchase.supplier}.`,
      `Хотим оформить закупку: ${purchase.itemName}, ${purchase.quantity} шт.`,
      `Ориентировочная сумма: ${purchase.amountRub.toLocaleString("ru-RU")} ₽.`,
      `Причина закупки: ${purchase.reason}.`,
      "Подтвердите, пожалуйста, наличие и сроки поставки."
    ].join("\n");
    openPreparedMessage(purchase.messenger, purchase.supplierPhone, message);
  }

  function resendPurchase(purchase: Purchase) {
    if (!workspace) return;
    if (!purchase.supplierPhone) {
      setError("У этой закупки нет телефона поставщика.");
      return;
    }
    openPurchaseMessage(purchase);
    const updated = {
      ...workspace,
      purchases: workspace.purchases.map((item) => (item.id === purchase.id ? { ...item, messageSentAt: new Date().toISOString() } : item))
    };
    setError("");
    sync(updated, purchase.messenger === "Telegram" ? "Открыли Telegram. Текст сообщения скопирован, вставьте его в чат." : `Открыли ${purchase.messenger} с сообщением поставщику.`);
  }

  return (
    <AppShell>
      <Toast message={notice} />
      <div className="topbar">
        <div>
          <p className="eyebrow">Закупки</p>
          <h1>Создание закупок и согласование</h1>
          <p className="muted">Любая новая закупка попадает в очередь рисков, пока владелец не подтвердит действие.</p>
        </div>
      </div>

      <section className="grid two">
        <article className="card">
          <h2>Новая закупка</h2>
          <form className="grid" onSubmit={createPurchase}>
            <input className="input" name="itemName" placeholder="Что закупаем" />
            <input className="input" name="supplier" placeholder="Поставщик" />
            <input className="input" name="supplierPhone" placeholder="Телефон поставщика" inputMode="tel" />
            <select className="input" name="messenger" defaultValue="WhatsApp">
              <option>WhatsApp</option>
              <option>Telegram</option>
              <option>SMS</option>
            </select>
            <select className="input" name="mode" defaultValue="Ручной">
              <option value="Ручной">Ручной режим</option>
              <option value="ИИ">ИИ сам отправит поставщику — в разработке</option>
            </select>
            <input className="input" name="quantity" placeholder="Количество" type="number" min="1" />
            <input className="input" name="amountRub" placeholder="Сумма, ₽" inputMode="decimal" />
            <textarea className="textarea" name="reason" placeholder="Зачем нужна закупка" />
            <p className="status">
              <Bot size={14} />
              Автоматический ИИ-заказ появится после подключения официальных API мессенджеров.
            </p>
            {error ? <p className="status warn">{error}</p> : null}
            <button className="button primary" type="submit">
              <ShoppingCart size={17} />
              Создать закупку
            </button>
          </form>
        </article>

        <article className="card list-card">
          <h2>Список закупок</h2>
          {!workspace?.purchases.length ? (
            <p className="muted">Закупок пока нет. Создайте первую закупку слева.</p>
          ) : (
            <div className="list scroll-panel">
              {workspace.purchases.map((purchase) => (
                <div className="row" key={purchase.id}>
                  <div>
                    <strong>{purchase.itemName}</strong>
                    <p className="muted" style={{ margin: "4px 0 0" }}>
                      {purchase.supplier} · {purchase.quantity} шт. · {purchase.amountRub.toLocaleString("ru-RU")} ₽ · {purchase.status}
                    </p>
                    <p className="muted" style={{ margin: "4px 0 0" }}>
                      {purchase.supplierPhone || "телефон не указан"} · {purchase.messenger} · {purchase.mode === "ИИ" ? "ИИ в разработке" : "ручной режим"}
                    </p>
                    {purchase.messageSentAt ? (
                      <p className="status good" style={{ marginTop: 8 }}>
                        Сообщение подготовлено {new Date(purchase.messageSentAt).toLocaleDateString("ru-RU")}
                      </p>
                    ) : null}
                  </div>
                  <div className="row-actions">
                    {purchase.status === "Оплачено" || purchase.status === "Получено" ? (
                      <CheckCircle2 color="var(--good)" />
                    ) : (
                      <>
                        <button className="button" type="button" onClick={() => resendPurchase(purchase)}>
                          <MessageCircle size={16} />
                          Отправить
                        </button>
                        {purchase.status === "Заказано" ? null : (
                          <button className="button" type="button" onClick={() => markOrdered(purchase)}>
                            Заказано
                          </button>
                        )}
                        <button className="button" type="button" onClick={() => markPaid(purchase)}>
                          <CreditCard size={16} />
                          Оплачено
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
