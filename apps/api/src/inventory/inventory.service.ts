import { Injectable } from "@nestjs/common";
import { PrismaService } from "../common/prisma/prisma.service";

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  lowStock(businessId: string) {
    return this.prisma.product.findMany({ where: { businessId, stock: { lte: 10 } }, orderBy: { stock: "asc" } });
  }

  async createPurchaseSuggestions(businessId: string) {
    const items = await this.lowStock(businessId);
    return Promise.all(
      items.map((item) =>
        this.prisma.purchaseOrder.create({
          data: {
            businessId,
            productId: item.id,
            quantity: Math.max(item.reorderPoint * 2 - item.stock, item.reorderPoint),
            status: "PENDING_APPROVAL"
          }
        })
      )
    );
  }
}
