import { Injectable } from "@nestjs/common";
import { PrismaService } from "../common/prisma/prisma.service";

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  list(businessId: string, q?: string) {
    return this.prisma.customer.findMany({
      where: {
        businessId,
        ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] } : {})
      },
      orderBy: { updatedAt: "desc" },
      take: 50
    });
  }
}
