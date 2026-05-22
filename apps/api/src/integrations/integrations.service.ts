import { Injectable } from "@nestjs/common";
import { IntegrationStatus, IntegrationType } from "@prisma/client";
import { PrismaService } from "../common/prisma/prisma.service";

@Injectable()
export class IntegrationsService {
  constructor(private readonly prisma: PrismaService) {}

  list(businessId: string) {
    return this.prisma.integration.findMany({ where: { businessId }, orderBy: { type: "asc" } });
  }

  connect(businessId: string, type: IntegrationType, provider: string) {
    return this.prisma.integration.upsert({
      where: { businessId_type_provider: { businessId, type, provider } },
      create: { businessId, type, provider, status: IntegrationStatus.CONNECTED, scopes: [] },
      update: { status: IntegrationStatus.CONNECTED, lastSyncAt: new Date() }
    });
  }
}
