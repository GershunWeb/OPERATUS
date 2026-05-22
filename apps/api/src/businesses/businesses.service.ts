import { Injectable } from "@nestjs/common";
import { PrismaService } from "../common/prisma/prisma.service";

@Injectable()
export class BusinessesService {
  constructor(private readonly prisma: PrismaService) {}

  listForUser(userId: string) {
    return this.prisma.business.findMany({
      where: { memberships: { some: { userId } } },
      include: { subscription: true, _count: { select: { integrations: true, customers: true, tasks: true } } },
      orderBy: { createdAt: "asc" }
    });
  }
}
