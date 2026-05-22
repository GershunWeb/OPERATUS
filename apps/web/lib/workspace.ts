export type WorkspaceState = {
  userName: string;
  email: string;
  businessName: string;
  password: string;
  registeredAt: string;
  metrics: {
    revenueCents: number;
    profitCents: number;
    expensesCents: number;
    aiThreads: number;
    openInvoices: number;
    overdueInvoices: number;
    savedHours: number;
  };
  integrations: number;
  connectedIntegrations: string[];
  integrationConfigs: Record<string, IntegrationConfig>;
  team: TeamMember[];
  onboarding: OnboardingState;
  subscriptionPlan: "Базовый" | "Профессиональный";
  invoices: Invoice[];
  purchases: Purchase[];
  approvals: string[];
  reports: string[];
};

export type TeamMember = {
  fullName: string;
  role: string;
  description: string;
};

export type OnboardingState = {
  businessProfile: boolean;
  integrations: boolean;
  approvals: boolean;
  team: boolean;
  completedAt?: string;
};

export type Invoice = {
  id: string;
  customerName: string;
  customerPhone: string;
  messenger: Messenger;
  mode: OperationMode;
  amountRub: number;
  dueDate: string;
  description: string;
  status: "Черновик" | "Отправлен" | "Оплачен";
  reminderSentAt?: string;
  createdAt: string;
};

export type Purchase = {
  id: string;
  itemName: string;
  supplier: string;
  supplierPhone: string;
  messenger: Messenger;
  mode: OperationMode;
  quantity: number;
  amountRub: number;
  reason: string;
  status: "На согласовании" | "Заказано" | "Оплачено" | "Получено";
  messageSentAt?: string;
  paidAt?: string;
  createdAt: string;
};

export type Messenger = "WhatsApp" | "Telegram" | "SMS";
export type OperationMode = "Ручной" | "ИИ";

export type IntegrationConfig = {
  csvUrl?: string;
  phone?: string;
  botToken?: string;
  chatId?: string;
  subdomain?: string;
  phoneNumberId?: string;
  businessAccountId?: string;
  accessToken?: string;
  lastSyncAt?: string;
  importedRows?: number;
  importedDeals?: number;
  importedContacts?: number;
};

const KEY = "operatus.workspace";
const SESSION_KEY = "operatus.session";

function rubToCents(value: number) {
  return Math.max(0, Math.round(value * 100));
}

export function parseRubAmount(value: FormDataEntryValue | null) {
  const normalized = String(value ?? "")
    .replace(/\s/g, "")
    .replace(",", ".")
    .trim();
  if (!normalized) return 0;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

export function createWorkspace(input: {
  userName: string;
  email: string;
  businessName: string;
  password: string;
  revenueRub: number;
  profitRub: number;
}): WorkspaceState {
  const revenueCents = rubToCents(input.revenueRub);
  const profitCents = rubToCents(input.profitRub);

  return {
    userName: input.userName,
    email: input.email,
    businessName: input.businessName,
    password: input.password,
    registeredAt: new Date().toISOString(),
    metrics: {
      revenueCents,
      profitCents,
      expensesCents: 0,
      aiThreads: 0,
      openInvoices: 0,
      overdueInvoices: 0,
      savedHours: 0
    },
    integrations: 0,
    connectedIntegrations: [],
    integrationConfigs: {},
    team: [],
    onboarding: {
      businessProfile: false,
      integrations: false,
      approvals: false,
      team: false
    },
    subscriptionPlan: "Базовый",
    invoices: [],
    purchases: [],
    approvals: [],
    reports: []
  };
}

export const createEmptyWorkspace = createWorkspace;

export function loadWorkspace(): WorkspaceState | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(KEY);
  if (!raw) return null;
  const parsed = JSON.parse(raw) as WorkspaceState;
  const invoices = (parsed.invoices ?? []).map((invoice) => ({
    ...invoice,
    customerPhone: invoice.customerPhone ?? "",
    messenger: invoice.messenger ?? ("WhatsApp" as const),
    mode: invoice.mode ?? ("Ручной" as const)
  }));
  const purchases = (parsed.purchases ?? []).map((purchase) => ({
    ...purchase,
    supplierPhone: purchase.supplierPhone ?? "",
    messenger: purchase.messenger ?? ("WhatsApp" as const),
    mode: purchase.mode ?? ("Ручной" as const)
  }));
  const openInvoices = invoices.filter((invoice) => invoice.status !== "Оплачен").length;
  const overdueInvoices = invoices.filter((invoice) => invoice.status !== "Оплачен" && new Date(invoice.dueDate) < new Date()).length;
  return {
    ...parsed,
    metrics: {
      ...parsed.metrics,
      expensesCents: parsed.metrics.expensesCents ?? 0,
      openInvoices,
      overdueInvoices
    },
    connectedIntegrations: parsed.connectedIntegrations ?? [],
    integrationConfigs: parsed.integrationConfigs ?? {},
    team: parsed.team ?? [],
    onboarding: parsed.onboarding ?? {
      businessProfile: false,
      integrations: false,
      approvals: false,
      team: false
    },
    subscriptionPlan: parsed.subscriptionPlan ?? "Базовый",
    invoices,
    purchases,
    integrations: parsed.connectedIntegrations?.length ?? parsed.integrations ?? 0
  };
}

export function saveWorkspace(workspace: WorkspaceState) {
  window.localStorage.setItem(KEY, JSON.stringify(workspace));
  window.dispatchEvent(new Event("operatus-workspace"));
}

export function startSession(email: string) {
  window.localStorage.setItem(SESSION_KEY, email);
  window.dispatchEvent(new Event("operatus-workspace"));
}

export function endSession() {
  window.localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new Event("operatus-workspace"));
}

export function hasSession() {
  if (typeof window === "undefined") return false;
  return Boolean(window.localStorage.getItem(SESSION_KEY));
}

export function clearWorkspace() {
  window.localStorage.removeItem(KEY);
  window.localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new Event("operatus-workspace"));
}

export function hasOperationalData(workspace: WorkspaceState) {
  return (
    workspace.metrics.revenueCents > 0 ||
    workspace.metrics.profitCents > 0 ||
    workspace.metrics.expensesCents > 0 ||
    workspace.metrics.aiThreads > 0 ||
    workspace.metrics.openInvoices > 0 ||
    workspace.connectedIntegrations.length > 0 ||
    workspace.approvals.length > 0
  );
}
