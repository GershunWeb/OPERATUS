import { NextRequest, NextResponse } from "next/server";

function normalizeSubdomain(value: string) {
  return value
    .replace(/^https?:\/\//, "")
    .replace(/\.amocrm\.(ru|com).*$/, "")
    .replace(/\/.*$/, "")
    .trim();
}

function extractPhone(contact: any) {
  const fields = contact?.custom_fields_values ?? [];
  for (const field of fields) {
    if (String(field?.field_code ?? "").toUpperCase() === "PHONE") {
      return String(field?.values?.[0]?.value ?? "");
    }
  }
  return "";
}

async function amoFetch(subdomain: string, token: string, path: string) {
  const response = await fetch(`https://${subdomain}.amocrm.ru${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json"
    },
    cache: "no-store"
  });

  if (!response.ok) {
    throw new Error(`${path}:${response.status}`);
  }

  return response.json();
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as { subdomain?: string; accessToken?: string };
  if (!body.subdomain || !body.accessToken) {
    return NextResponse.json({ ok: false, error: "AMO_CREDENTIALS_REQUIRED" }, { status: 400 });
  }

  const subdomain = normalizeSubdomain(body.subdomain);

  try {
    const [account, leads, contacts] = await Promise.all([
      amoFetch(subdomain, body.accessToken, "/api/v4/account"),
      amoFetch(subdomain, body.accessToken, "/api/v4/leads?limit=50"),
      amoFetch(subdomain, body.accessToken, "/api/v4/contacts?limit=50")
    ]);

    const normalizedLeads =
      leads?._embedded?.leads?.map((lead: any) => ({
        id: String(lead.id),
        name: String(lead.name ?? "Сделка AmoCRM"),
        price: Number(lead.price ?? 0),
        createdAt: lead.created_at ? new Date(Number(lead.created_at) * 1000).toISOString() : new Date().toISOString()
      })) ?? [];

    const normalizedContacts =
      contacts?._embedded?.contacts?.map((contact: any) => ({
        id: String(contact.id),
        name: String(contact.name ?? "Контакт AmoCRM"),
        phone: extractPhone(contact)
      })) ?? [];

    return NextResponse.json({
      ok: true,
      account: { name: account?.name ?? subdomain, subdomain },
      leads: normalizedLeads,
      contacts: normalizedContacts
    });
  } catch (error) {
    return NextResponse.json({ ok: false, error: "AMO_SYNC_FAILED", detail: error instanceof Error ? error.message : "Unknown error" }, { status: 400 });
  }
}
