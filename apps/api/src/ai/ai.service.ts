import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import OpenAI from "openai";
import { PrismaService } from "../common/prisma/prisma.service";

@Injectable()
export class AiService {
  private readonly client: OpenAI;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService
  ) {
    this.client = new OpenAI({ apiKey: config.get("OPENAI_API_KEY", "missing") });
  }

  async runOperator(businessId: string, prompt: string) {
    const business = await this.prisma.business.findUnique({ where: { id: businessId } });
    const customers = await this.prisma.customer.findMany({ where: { businessId }, take: 10, orderBy: { updatedAt: "desc" } });
    const system = [
      "You are Operatus, an autonomous AI operator for SMBs.",
      "Act conservatively, cite data you used, and propose human approval for financial or legal irreversible actions.",
      `Business: ${business?.name}. Locale: ${business?.locale}. Currency: ${business?.currency}.`
    ].join("\n");
    const response = await this.client.chat.completions.create({
      model: this.config.get("OPENAI_MODEL", "gpt-4.1-mini"),
      temperature: 0.2,
      messages: [
        { role: "system", content: system },
        { role: "user", content: `Recent customers: ${JSON.stringify(customers)}\n\nRequest: ${prompt}` }
      ]
    });
    const answer = response.choices[0]?.message.content ?? "";
    await this.prisma.auditLog.create({ data: { businessId, action: "AI_OPERATOR_RUN", entity: "ai", metadata: { prompt, answer } } });
    return { answer };
  }
}
