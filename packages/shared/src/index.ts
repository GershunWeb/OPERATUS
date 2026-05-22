export const ROLES = ["OWNER", "MANAGER", "EMPLOYEE"] as const;
export type Role = (typeof ROLES)[number];

export const INTEGRATION_TYPES = [
  "WHATSAPP",
  "TELEGRAM",
  "CRM",
  "BANK",
  "GOOGLE_WORKSPACE",
  "POS",
  "EMAIL",
  "DOCUMENTS"
] as const;
export type IntegrationType = (typeof INTEGRATION_TYPES)[number];

export type BusinessContext = {
  businessId: string;
  locale: "en" | "ru" | "es" | "de" | "fr";
  currency: string;
};

export type OperatorIntent =
  | "ANSWER_CUSTOMER"
  | "CREATE_INVOICE"
  | "PAYMENT_REMINDER"
  | "ANALYZE_FINANCE"
  | "GENERATE_REPORT"
  | "CREATE_PURCHASE_ORDER"
  | "MANAGE_TASK";

export type ApiEnvelope<T> = {
  data: T;
  requestId: string;
};
