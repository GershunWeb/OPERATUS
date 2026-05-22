import { readFile, writeFile } from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const dbPath = path.resolve(process.cwd(), "../../data/users.json");

type UsersDb = {
  users: Array<{
    email: string;
    lastLoginAt?: string;
    lastLoginContext?: unknown;
    loginEvents: unknown[];
  }>;
};

function getIp(request: NextRequest) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "локальный dev IP";
}

async function readDb(): Promise<UsersDb> {
  try {
    return JSON.parse(await readFile(dbPath, "utf8")) as UsersDb;
  } catch {
    return { users: [] };
  }
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const client = body.client ?? {};
  const db = await readDb();
  const user = db.users.find((item) => item.email === body.email);
  if (!user) return NextResponse.json({ ok: false, error: "USER_NOT_FOUND" }, { status: 404 });

  const context = {
    at: new Date().toISOString(),
    ip: getIp(request),
    region: client.region || request.headers.get("accept-language") || "не определён",
    timeZone: client.timeZone || "не определена",
    language: client.language || request.headers.get("accept-language") || "не определён",
    device: {
      userAgent: client.userAgent || request.headers.get("user-agent") || "не определён",
      platform: client.platform || "не определена",
      vendor: client.vendor || "не определён",
      screen: client.screen || "не определён"
    }
  };
  user.lastLoginAt = context.at;
  user.lastLoginContext = context;
  user.loginEvents = [...(user.loginEvents ?? []), context];
  await writeFile(dbPath, JSON.stringify(db, null, 2), "utf8");
  return NextResponse.json({ ok: true });
}
