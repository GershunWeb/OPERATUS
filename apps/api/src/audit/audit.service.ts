import { Injectable } from "@nestjs/common";
import { PrismaService } from "../common/prisma/prisma.service";

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  list(businessId: string) {
    return this.prisma.auditLog.findMany({ where: { businessId }, orderBy: { createdAt: "desc" }, take: 100 });
  }
}
