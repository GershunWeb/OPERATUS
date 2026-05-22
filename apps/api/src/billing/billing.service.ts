import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InvoiceStatus } from "@prisma/client";
import Stripe from "stripe";
import { PrismaService } from "../common/prisma/prisma.service";

@Injectable()
export class BillingService {
  private readonly stripe: Stripe;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService
  ) {
    this.stripe = new Stripe(config.get("STRIPE_SECRET_KEY", "sk_test_missing"), { apiVersion: "2025-02-24.acacia" });
  }

  summary(businessId: string) {
    return this.prisma.invoice.groupBy({
      by: ["status"],
      where: { businessId },
      _sum: { amountCents: true },
      _count: true
    });
  }

  createInvoice(businessId: string, customerId: string, amountCents: number, currency: string, description: string) {
    return this.prisma.invoice.create({
      data: { businessId, customerId, amountCents, currency, description, status: InvoiceStatus.DRAFT }
    });
  }
}
