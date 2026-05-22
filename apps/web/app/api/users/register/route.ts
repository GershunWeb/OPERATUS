import { createHash, randomUUID } from "crypto";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const dbPath = path.resolve(process.cwd(), "../../data/users.json");

type UserRecord = {
  id: string;
  userName: string;
  email: string;
  businessName: string;
  password: string;
  passwordHash: string;
  registeredAt: string;
  profile: unknown;
  registrationContext: RequestContext;
  loginEvents: RequestContext[];
};

type UsersDb = { users: UserRecord[] };

type RequestContext = {
  at: string;
  ip: string;
  region: string;
  timeZone: string;
  language: string;
  device: {
    userAgent: string;
    platform: string;
    vendor: string;
    screen: string;
  };
};

function hashPassword(password: string) {
  return createHash("sha256").update(password).digest("hex");
}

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

async function writeDb(db: UsersDb) {
  await mkdir(path.dirname(dbPath), { recursive: true });
  await writeFile(dbPath, JSON.stringify(db, null, 2), "utf8");
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const workspace = body.workspace;
  const client = body.client ?? {};
  const context: RequestContext = {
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
  const db = await readDb();
  const safeProfile = { ...workspace, password: undefined };
  const existingIndex = db.users.findIndex((user) => user.email === workspace.email);
  const existing = existingIndex >= 0 ? db.users[existingIndex] : undefined;
  const record: UserRecord = {
    id: existing?.id ?? randomUUID(),
    userName: workspace.userName,
    email: workspace.email,
    businessName: workspace.businessName,
    password: workspace.password,
    passwordHash: hashPassword(workspace.password),
    registeredAt: workspace.registeredAt,
    profile: safeProfile,
    registrationContext: existing?.registrationContext ?? context,
    loginEvents: [...(existing?.loginEvents ?? []), context]
  };
  if (existingIndex >= 0) db.users[existingIndex] = record;
  else db.users.push(record);
  await writeDb(db);
  return NextResponse.json({ ok: true, id: record.id });
}
