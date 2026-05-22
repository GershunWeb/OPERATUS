import { PrismaClient, Role } from "@prisma/client";
import argon2 from "argon2";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await argon2.hash("OperatusDemo!2026");
  const owner = await prisma.user.upsert({
    where: { email: "owner@operatus.ai" },
    update: {},
    create: { email: "owner@operatus.ai", name: "Amina Owner", passwordHash }
  });

  const business = await prisma.business.upsert({
    where: { id: "demo-business" },
    update: {},
    create: { id: "demo-business", name: "Northline Studio", locale: "ru", currency: "RUB" }
  });

  await prisma.membership.upsert({
    where: { userId_businessId: { userId: owner.id, businessId: business.id } },
    update: { role: Role.OWNER },
    create: { userId: owner.id, businessId: business.id, role: Role.OWNER }
  });

  await prisma.subscription.upsert({
    where: { businessId: business.id },
    update: {},
    create: { businessId: business.id, plan: "Scale", status: "trialing" }
  });

  await prisma.customer.createMany({
    data: [
      { businessId: business.id, externalId: "tg_1001", name: "Mira Petrova", email: "mira@example.com", phone: "+79990000001", tags: ["vip"] },
      { businessId: business.id, externalId: "wa_1002", name: "Ivan Sokolov", email: "ivan@example.com", phone: "+79990000002", tags: ["invoice-overdue"] }
    ],
    skipDuplicates: true
  });

  const customer = await prisma.customer.findFirstOrThrow({ where: { businessId: business.id } });
  await prisma.invoice.createMany({
    data: [
      { businessId: business.id, customerId: customer.id, amountCents: 240000, currency: "RUB", description: "Monthly operations package", status: "PAID", paidAt: new Date() },
      { businessId: business.id, customerId: customer.id, amountCents: 78000, currency: "RUB", description: "Custom onboarding", status: "SENT" }
    ]
  });
  await prisma.expense.createMany({
    data: [
      { businessId: business.id, category: "Software", vendor: "OpenAI", amountCents: 19000, currency: "RUB", occurredAt: new Date() },
      { businessId: business.id, category: "Logistics", vendor: "CDEK", amountCents: 42000, currency: "RUB", occurredAt: new Date() }
    ]
  });
  await prisma.product.createMany({
    data: [
      { businessId: business.id, sku: "BOX-10", name: "Premium packaging", stock: 6, reorderPoint: 20, unitCostCents: 13000 },
      { businessId: business.id, sku: "CARD-01", name: "Thank-you card", stock: 140, reorderPoint: 50, unitCostCents: 1200 }
    ],
    skipDuplicates: true
  });
  await prisma.task.createMany({
    data: [
      { businessId: business.id, title: "Approve payment reminder sequence", status: "IN_PROGRESS", priority: 3 },
      { businessId: business.id, title: "Review low-stock purchase order", status: "TODO", priority: 2 }
    ]
  });
  await prisma.integration.createMany({
    data: [
      { businessId: business.id, type: "TELEGRAM", provider: "Telegram Bot API", status: "CONNECTED", scopes: ["messages"] },
      { businessId: business.id, type: "GOOGLE_WORKSPACE", provider: "Google Sheets", status: "CONNECTED", scopes: ["sheets.read", "sheets.write"] },
      { businessId: business.id, type: "BANK", provider: "Stripe", status: "DEGRADED", scopes: ["payments"] }
    ],
    skipDuplicates: true
  });
}

main().finally(async () => prisma.$disconnect());
