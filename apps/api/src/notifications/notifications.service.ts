import { Injectable } from "@nestjs/common";
import { PrismaService } from "../common/prisma/prisma.service";

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  list(businessId: string) {
    return this.prisma.notification.findMany({ where: { businessId }, orderBy: { createdAt: "desc" }, take: 50 });
  }
}
