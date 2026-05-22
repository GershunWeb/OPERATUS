import { NextRequest, NextResponse } from "next/server";

function toCsvUrl(input: string) {
  const trimmed = input.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([^/]+)/);
  if (!match) return trimmed;
  const gid = trimmed.match(/[?#&]gid=(\d+)/)?.[1] ?? "0";
  return `https://docs.google.com/spreadsheets/d/${match[1]}/export?format=csv&gid=${gid}`;
}

function parseCsv(text: string) {
  const rows: string[][] = [];
  let current = "";
  let row: string[] = [];
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];

    if (char === '"' && quoted && next === '"') {
      current += '"';
      index += 1;
      continue;
    }
    if (char === '"') {
      quoted = !quoted;
      continue;
    }
    if (char === "," && !quoted) {
      row.push(current.trim());
      current = "";
      continue;
    }
    if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") index += 1;
      row.push(current.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      current = "";
      continue;
    }
    current += char;
  }

  row.push(current.trim());
  if (row.some(Boolean)) rows.push(row);

  const headers = rows[0]?.map((header) => header.trim()) ?? [];
  return rows.slice(1).map((values) =>
    Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""]))
  );
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as { csvUrl?: string };
  if (!body.csvUrl) {
    return NextResponse.json({ ok: false, error: "CSV_URL_REQUIRED" }, { status: 400 });
  }

  const csvUrl = toCsvUrl(body.csvUrl);
  const response = await fetch(csvUrl, { cache: "no-store" });
  if (!response.ok) {
    return NextResponse.json({ ok: false, error: "GOOGLE_SHEETS_FETCH_FAILED", status: response.status }, { status: 400 });
  }

  const csv = await response.text();
  const rows = parseCsv(csv);
  return NextResponse.json({ ok: true, rows, count: rows.length });
}
