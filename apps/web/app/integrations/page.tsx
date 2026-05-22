"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, PlugZap, RefreshCw, Settings, Trash2, X } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Toast } from "@/components/ui/toast";
import { integrations } from "@/lib/data";
import { loadWorkspace, parseRubAmount, saveWorkspace, type IntegrationConfig, type Invoice, type Purchase, type WorkspaceState } from "@/lib/workspace";

type IntegrationName = "Google Sheets" | "AmoCRM" | "Telegram" | "WhatsApp Business";
type SheetRow = Record<string, string>;

export default function IntegrationsPage() {
  const [workspace, setWorkspace] = useState<WorkspaceState | null>(null);
  const [notice, setNotice] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState<IntegrationName | null>(null);
  const [syncing, setSyncing] = useState("");

  useEffect(() => {
    setWorkspace(loadWorkspace());
  }, []);

  const connectedItems = useMemo(() => {
    const connected = workspace?.connectedIntegrations ?? [];
    return integrations.filter((integration) => connected.includes(integration.name));
  }, [workspace]);

  function notify(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2400);
  }

  function connect(name: string) {
    if (!workspace) {
      notify("Сначала зарегистрируйте аккаунт, чтобы подключать интеграции.");
      return;
    }
    if (workspace.connectedIntegrations.includes(name)) {
      notify(`${name} уже подключён.`);
      return;
    }
    const connectedIntegrations = [...workspace.connectedIntegrations, name];
    const updated = { ...workspace, connectedIntegrations, integrations: connectedIntegrations.length };
    saveWorkspace(updated);
    setWorkspace(updated);
    setPickerOpen(false);
    notify(`${name} подключён.`);
  }

  function remove(name: string) {
    if (!workspace) return;
    const connectedIntegrations = workspace.connectedIntegrations.filter((item) => item !== name);
    const integrationConfigs = { ...workspace.integrationConfigs };
    delete integrationConfigs[name];
    const updated = { ...workspace, connectedIntegrations, integrationConfigs, integrations: connectedIntegrations.length };
    saveWorkspace(updated);
    setWorkspace(updated);
    notify(`${name} удалён из подключений.`);
  }

  function saveConfig(name: IntegrationName, config: IntegrationConfig) {
    if (!workspace) return;
    const updated = {
      ...workspace,
      integrationConfigs: {
        ...workspace.integrationConfigs,
        [name]: {
          ...workspace.integrationConfigs[name],
          ...config
        }
      }
    };
    saveWorkspace(updated);
    setWorkspace(updated);
    notify("Настройки интеграции сохранены.");
  }

  function pick(row: SheetRow, keys: string[]) {
    const found = Object.entries(row).find(([key]) => keys.includes(key.trim().toLowerCase()));
    return found?.[1]?.trim() ?? "";
  }

  function mapSheetRows(rows: SheetRow[]) {
    const invoices: Invoice[] = [];
    const purchases: Purchase[] = [];
    let revenueCents = 0;
    let profitCents = 0;
    let expensesCents = 0;

    rows.forEach((row) => {
      const type = pick(row, ["тип", "type", "операция", "operation"]).toLowerCase();
      const name = pick(row, ["клиент", "customer", "name", "название", "поставщик"]) || "Импорт Google Sheets";
      const phone = pick(row, ["телефон", "phone", "номер"]);
      const amount = parseRubAmount(pick(row, ["сумма", "amount", "выручка", "revenue", "расход", "expense"]));
      const description = pick(row, ["описание", "description", "комментарий", "comment"]) || "Импортировано из Google Sheets";
      const dueDate = pick(row, ["срок", "due", "dueDate", "дата"]) || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
      if (!amount || Number.isNaN(amount)) return;

      if (type.includes("счет") || type.includes("счёт") || type.includes("invoice")) {
        invoices.push({
          id: crypto.randomUUID(),
          customerName: name,
          customerPhone: phone,
          messenger: "WhatsApp",
          mode: "Ручной",
          amountRub: amount,
          dueDate,
          description,
          status: "Отправлен",
          createdAt: new Date().toISOString()
        });
        return;
      }

      if (type.includes("закуп") || type.includes("purchase") || type.includes("расход") || type.includes("expense")) {
        const paid = type.includes("опла") || type.includes("paid") || type.includes("расход") || type.includes("expense");
        const purchase: Purchase = {
          id: crypto.randomUUID(),
          itemName: description,
          supplier: name,
          supplierPhone: phone,
          messenger: "WhatsApp",
          mode: "Ручной",
          quantity: 1,
          amountRub: amount,
          reason: "Импортировано из Google Sheets",
          status: paid ? "Оплачено" : "На согласовании",
          createdAt: new Date().toISOString()
        };
        if (paid) purchase.paidAt = new Date().toISOString();
        purchases.push(purchase);
        if (paid) expensesCents += Math.round(amount * 100);
        return;
      }

      if (type.includes("приб") || type.includes("profit")) profitCents += Math.round(amount * 100);
      else revenueCents += Math.round(amount * 100);
    });

    return { invoices, purchases, revenueCents, profitCents, expensesCents };
  }

  async function syncGoogleSheets() {
    if (!workspace) return;
    const config = workspace.integrationConfigs["Google Sheets"];
    if (!config?.csvUrl) {
      notify("Сначала вставьте ссылку на Google Sheet в настройках.");
      return;
    }
    setSyncing("Google Sheets");
    try {
      const response = await fetch("/api/integrations/google-sheets/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csvUrl: config.csvUrl })
      });
      const data = (await response.json()) as { ok: boolean; rows?: SheetRow[]; count?: number };
      if (!response.ok || !data.ok || !data.rows) throw new Error("Google Sheets не вернул данные.");
      const mapped = mapSheetRows(data.rows);
      const updated = {
        ...workspace,
        invoices: [...mapped.invoices, ...workspace.invoices],
        purchases: [...mapped.purchases, ...workspace.purchases],
        integrationConfigs: {
          ...workspace.integrationConfigs,
          "Google Sheets": {
            ...config,
            lastSyncAt: new Date().toISOString(),
            importedRows: data.count ?? data.rows.length
          }
        },
        reports: [`Google Sheets: импортировано ${data.count ?? data.rows.length} строк`, ...workspace.reports],
        metrics: {
          ...workspace.metrics,
          revenueCents: workspace.metrics.revenueCents + mapped.revenueCents,
          profitCents: workspace.metrics.profitCents + mapped.profitCents - mapped.expensesCents,
          expensesCents: workspace.metrics.expensesCents + mapped.expensesCents,
          openInvoices: workspace.metrics.openInvoices + mapped.invoices.length
        }
      };
      saveWorkspace(updated);
      setWorkspace(loadWorkspace());
      notify(`Google Sheets синхронизирован: ${data.count ?? data.rows.length} строк.`);
    } catch {
      notify("Не удалось прочитать Google Sheets. Проверьте доступ по ссылке.");
    } finally {
      setSyncing("");
    }
  }

  async function syncAmoCrm() {
    if (!workspace) return;
    const config = workspace.integrationConfigs.AmoCRM;
    if (!config?.subdomain || !config?.accessToken) {
      notify("Сначала укажите поддомен AmoCRM и access token.");
      return;
    }
    setSyncing("AmoCRM");
    try {
      const response = await fetch("/api/integrations/amocrm/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subdomain: config.subdomain, accessToken: config.accessToken })
      });
      const data = (await response.json()) as { ok: boolean; leads?: Array<{ id: string; name: string; price: number; createdAt: string }>; contacts?: Array<{ id: string; name: string; phone: string }> };
      if (!response.ok || !data.ok || !data.leads) throw new Error("AmoCRM не вернул сделки.");
      const existing = new Set(workspace.invoices.map((invoice) => invoice.description));
      const invoices = data.leads
        .filter((lead) => lead.price > 0 && !existing.has(`AmoCRM lead ${lead.id}`))
        .map<Invoice>((lead) => ({
          id: crypto.randomUUID(),
          customerName: lead.name,
          customerPhone: data.contacts?.[0]?.phone ?? "",
          messenger: "WhatsApp",
          mode: "Ручной",
          amountRub: lead.price,
          dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
          description: `AmoCRM lead ${lead.id}`,
          status: "Отправлен",
          createdAt: lead.createdAt
        }));
      const updated = {
        ...workspace,
        invoices: [...invoices, ...workspace.invoices],
        integrationConfigs: {
          ...workspace.integrationConfigs,
          AmoCRM: {
            ...config,
            lastSyncAt: new Date().toISOString(),
            importedDeals: data.leads.length,
            importedContacts: data.contacts?.length ?? 0
          }
        },
        reports: [`AmoCRM: синхронизировано ${data.leads.length} сделок`, ...workspace.reports],
        metrics: {
          ...workspace.metrics,
          openInvoices: workspace.metrics.openInvoices + invoices.length
        }
      };
      saveWorkspace(updated);
      setWorkspace(loadWorkspace());
      notify(`AmoCRM синхронизирован: ${data.leads.length} сделок.`);
    } catch {
      notify("Не удалось подключиться к AmoCRM. Проверьте поддомен и токен.");
    } finally {
      setSyncing("");
    }
  }

  return (
    <AppShell>
      <Toast message={notice} />
      <div className="topbar">
        <div>
          <p className="eyebrow">Центр интеграций</p>
          <h1>Подключите операционную систему бизнеса</h1>
          <p className="muted">
            {connectedItems.length === 0
              ? "Интеграций пока нет. Нажмите кнопку и выберите, что нужно подключить."
              : "Здесь отображаются только подключённые интеграции. Они участвуют в работе оператора и видны на главной панели."}
          </p>
        </div>
        <button className="button primary" type="button" onClick={() => setPickerOpen(true)}>
          <PlugZap size={17} />
          Добавить интеграцию
        </button>
      </div>

      <section className="card" style={{ marginBottom: 16 }}>
        <h2>Подключено: {connectedItems.length}</h2>
        <p className="muted" style={{ marginBottom: 0 }}>
          Неподключённые сервисы скрыты и не влияют на активность оператора.
        </p>
      </section>

      <section className="integration-grid">
        {connectedItems.length === 0 ? (
          <article className="card integration-card">
            <h2>0 интеграций</h2>
            <p className="muted">Выберите первую интеграцию через кнопку «Добавить интеграцию».</p>
          </article>
        ) : null}
        {connectedItems.map((integration) => (
          <article className="card integration-card" key={integration.name}>
            {(() => {
              const config = workspace?.integrationConfigs[integration.name];
              return (
                <>
            <div className="integration-card-head">
              <div>
                <strong>{integration.name}</strong>
                <p className="muted" style={{ margin: "5px 0 0" }}>
                  {integration.type}
                </p>
              </div>
              <span className="integration-icon">
                <Check size={18} />
              </span>
            </div>
            <p className="muted" style={{ margin: "14px 0 0" }}>
              Канал готов к работе оператора и будет отображаться в активности на главной панели.
            </p>
            {config?.phone ? (
              <p className="status" style={{ marginTop: 12 }}>
                Номер: {config.phone}
              </p>
            ) : null}
            <div className="integration-card-footer">
              <span className="status good">{config?.lastSyncAt ? "Синхронизировано" : config?.phone ? "Настроено" : "Подключено"}</span>
            </div>
            {integration.name === "Google Sheets" || integration.name === "AmoCRM" || integration.name === "Telegram" || integration.name === "WhatsApp Business" ? (
              <button className="button integration-remove" type="button" onClick={() => setSettingsOpen(integration.name as IntegrationName)}>
                <Settings size={16} />
                Настроить
              </button>
            ) : null}
            {integration.name === "Google Sheets" ? (
              <button className="button integration-remove" type="button" onClick={syncGoogleSheets} disabled={syncing === "Google Sheets"}>
                <RefreshCw size={16} />
                {syncing === "Google Sheets" ? "Синхронизация..." : "Синхронизировать"}
              </button>
            ) : null}
            {integration.name === "AmoCRM" ? (
              <button className="button integration-remove" type="button" onClick={syncAmoCrm} disabled={syncing === "AmoCRM"}>
                <RefreshCw size={16} />
                {syncing === "AmoCRM" ? "Синхронизация..." : "Синхронизировать"}
              </button>
            ) : null}
            <button className="button integration-remove" type="button" onClick={() => remove(integration.name)}>
              <Trash2 size={16} />
              Удалить
            </button>
                </>
              );
            })()}
          </article>
        ))}
      </section>

      {pickerOpen ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <article className="card modal">
            <div className="row">
              <div>
                <p className="eyebrow">Выбор интеграции</p>
                <h2 style={{ marginBottom: 0 }}>Что подключить?</h2>
              </div>
              <button className="button" type="button" onClick={() => setPickerOpen(false)} aria-label="Закрыть окно">
                <X size={17} />
              </button>
            </div>
            <div className="list modal-body" style={{ marginTop: 14 }}>
              {integrations.map((integration) => {
                const connected = Boolean(workspace?.connectedIntegrations.includes(integration.name));
                return (
                  <div className="row" key={integration.name}>
                    <div>
                      <strong>{integration.name}</strong>
                      <p className="muted" style={{ margin: "4px 0 0" }}>
                        {integration.type}
                      </p>
                    </div>
                    <button className="button primary" type="button" disabled={connected} onClick={() => connect(integration.name)}>
                      <PlugZap size={16} />
                      {connected ? "Уже подключено" : "Подключить"}
                    </button>
                  </div>
                );
              })}
            </div>
          </article>
        </div>
      ) : null}
      {settingsOpen ? (
        <IntegrationSettingsModal
          name={settingsOpen}
          config={workspace?.integrationConfigs[settingsOpen] ?? {}}
          onClose={() => setSettingsOpen(null)}
          onSave={(config) => {
            saveConfig(settingsOpen, config);
            setSettingsOpen(null);
          }}
        />
      ) : null}
    </AppShell>
  );
}

function IntegrationSettingsModal({
  name,
  config,
  onClose,
  onSave
}: {
  name: IntegrationName;
  config: IntegrationConfig;
  onClose: () => void;
  onSave: (config: IntegrationConfig) => void;
}) {
  const [csvUrl, setCsvUrl] = useState(config.csvUrl ?? "");
  const [phone, setPhone] = useState(config.phone ?? "");
  const [botToken, setBotToken] = useState(config.botToken ?? "");
  const [chatId, setChatId] = useState(config.chatId ?? "");
  const [subdomain, setSubdomain] = useState(config.subdomain ?? "");
  const [phoneNumberId, setPhoneNumberId] = useState(config.phoneNumberId ?? "");
  const [businessAccountId, setBusinessAccountId] = useState(config.businessAccountId ?? "");
  const [accessToken, setAccessToken] = useState(config.accessToken ?? "");

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <article className="card modal">
        <div className="row">
          <div>
            <p className="eyebrow">Настройки интеграции</p>
            <h2 style={{ marginBottom: 0 }}>{name}</h2>
          </div>
          <button className="button" type="button" onClick={onClose} aria-label="Закрыть окно">
            <X size={17} />
          </button>
        </div>
        {name === "Google Sheets" ? (
          <div className="grid" style={{ marginTop: 14 }}>
            <p className="muted">Вставьте ссылку на Google Sheet. Таблица должна быть доступна по ссылке или опубликована как CSV.</p>
            <input className="input" value={csvUrl} onChange={(event) => setCsvUrl(event.target.value)} placeholder="https://docs.google.com/spreadsheets/d/.../edit#gid=0" />
            <p className="muted">Колонки: Тип, Клиент, Телефон, Сумма, Описание, Дата. Тип может быть: счёт, закупка, расход, выручка, прибыль.</p>
            <button className="button primary" type="button" onClick={() => onSave({ csvUrl })}>
              Сохранить Google Sheets
            </button>
          </div>
        ) : null}
        {name === "AmoCRM" ? (
          <div className="grid" style={{ marginTop: 14 }}>
            <p className="muted">Укажите поддомен и долгоживущий access token AmoCRM. Сделки с бюджетом будут импортированы как открытые счета.</p>
            <input className="input" value={subdomain} onChange={(event) => setSubdomain(event.target.value)} placeholder="mycompany или mycompany.amocrm.ru" />
            <input className="input" value={accessToken} onChange={(event) => setAccessToken(event.target.value)} placeholder="Access token" type="password" />
            <button className="button primary" type="button" onClick={() => onSave({ subdomain, accessToken })}>
              Сохранить AmoCRM
            </button>
          </div>
        ) : null}
        {name === "Telegram" ? (
          <div className="grid" style={{ marginTop: 14 }}>
            <p className="muted">Сохраните номер Telegram бизнеса и данные бота. Для автоотправки нужен bot token и chat_id клиента/канала.</p>
            <input className="input" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Номер Telegram бизнеса, например +79990000000" inputMode="tel" />
            <input className="input" value={botToken} onChange={(event) => setBotToken(event.target.value)} placeholder="Bot token из @BotFather" type="password" />
            <input className="input" value={chatId} onChange={(event) => setChatId(event.target.value)} placeholder="Chat ID для тестовой отправки" />
            <p className="muted">Важно: бот может писать пользователю только если пользователь сначала начал диалог с ботом или находится в доступном боту чате.</p>
            <button className="button primary" type="button" onClick={() => onSave({ phone, botToken, chatId })}>
              Сохранить Telegram
            </button>
          </div>
        ) : null}
        {name === "WhatsApp Business" ? (
          <div className="grid" style={{ marginTop: 14 }}>
            <p className="muted">Сохраните номер WhatsApp Business и поля Cloud API. Они понадобятся для автоматической отправки через Meta.</p>
            <input className="input" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Номер WhatsApp Business, например +79990000000" inputMode="tel" />
            <input className="input" value={phoneNumberId} onChange={(event) => setPhoneNumberId(event.target.value)} placeholder="Phone Number ID из Meta" />
            <input className="input" value={businessAccountId} onChange={(event) => setBusinessAccountId(event.target.value)} placeholder="WhatsApp Business Account ID" />
            <input className="input" value={accessToken} onChange={(event) => setAccessToken(event.target.value)} placeholder="Permanent access token" type="password" />
            <p className="muted">Для сообщений вне 24-часового окна WhatsApp обычно требует заранее одобренные шаблоны сообщений.</p>
            <button className="button primary" type="button" onClick={() => onSave({ phone, phoneNumberId, businessAccountId, accessToken })}>
              Сохранить WhatsApp
            </button>
          </div>
        ) : null}
      </article>
    </div>
  );
}
