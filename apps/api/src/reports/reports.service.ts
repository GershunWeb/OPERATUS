import { Injectable } from "@nestjs/common";
import { PrismaService } from "../common/prisma/prisma.service";

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async executiveSummary(businessId: string) {
    const [revenue, expenses, openTasks, lowStock, conversations] = await Promise.all([
      this.prisma.invoice.aggregate({ where: { businessId, status: "PAID" }, _sum: { amountCents: true } }),
      this.prisma.expense.aggregate({ where: { businessId }, _sum: { amountCents: true } }),
      this.prisma.task.count({ where: { businessId, status: { not: "DONE" } } }),
      this.prisma.product.count({ where: { businessId, stock: { lte: 10 } } }),
      this.prisma.conversation.count({ where: { businessId } })
    ]);
    return {
      revenueCents: revenue._sum.amountCents ?? 0,
      expensesCents: expenses._sum.amountCents ?? 0,
      profitCents: (revenue._sum.amountCents ?? 0) - (expenses._sum.amountCents ?? 0),
      openTasks,
      lowStock,
      conversations
    };
  }
}
