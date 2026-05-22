import type { Messenger } from "@/lib/workspace";

export function cleanPhone(value: string) {
  return value.replace(/[^\d+]/g, "").replace(/^8/, "7");
}

export function buildMessengerUrl(messenger: Messenger, phone: string, message: string) {
  const clean = cleanPhone(phone);
  const encoded = encodeURIComponent(message);

  if (messenger === "WhatsApp") {
    return `https://wa.me/${clean.replace(/^\+/, "")}?text=${encoded}`;
  }

  if (messenger === "Telegram") {
    return `tg://resolve?phone=${clean.replace(/^\+/, "")}&text=${encoded}`;
  }

  return `sms:${clean}?&body=${encoded}`;
}

export function openPreparedMessage(messenger: Messenger, phone: string, message: string) {
  const url = buildMessengerUrl(messenger, phone, message);
  if (messenger === "Telegram") {
    void navigator.clipboard?.writeText(message).catch(() => undefined);
    window.location.href = url;
    return;
  }
  window.open(url, "_blank", "noopener,noreferrer");
}
