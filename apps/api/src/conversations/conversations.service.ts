import { Injectable } from "@nestjs/common";
import { Channel } from "@prisma/client";
import { PrismaService } from "../common/prisma/prisma.service";

@Injectable()
export class ConversationsService {
  constructor(private readonly prisma: PrismaService) {}

  inbox(businessId: string) {
    return this.prisma.conversation.findMany({
      where: { businessId },
      include: { customer: true, messages: { orderBy: { createdAt: "desc" }, take: 1 } },
      orderBy: { updatedAt: "desc" },
      take: 40
    });
  }

  async ingestMessage(businessId: string, channel: Channel, externalId: string, text: string) {
    const customer = await this.prisma.customer.upsert({
      where: { businessId_externalId: { businessId, externalId } },
      create: { businessId, externalId, name: "New customer" },
      update: { updatedAt: new Date() }
    });
    const conversation = await this.prisma.conversation.upsert({
      where: { businessId_channel_externalId: { businessId, channel, externalId } },
      create: { businessId, channel, externalId, customerId: customer.id },
      update: { updatedAt: new Date() }
    });
    return this.prisma.message.create({
      data: { businessId, conversationId: conversation.id, direction: "INBOUND", body: text }
    });
  }
}
