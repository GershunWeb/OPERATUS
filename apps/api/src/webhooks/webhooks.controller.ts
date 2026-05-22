import { Body, Controller, Headers, Post } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { Channel } from "@prisma/client";
import { ConversationsService } from "../conversations/conversations.service";

@ApiTags("webhooks")
@Controller("webhooks")
export class WebhooksController {
  constructor(private readonly conversations: ConversationsService) {}

  @Post("telegram/:businessId")
  telegram(@Headers("x-operatus-business-id") businessId: string, @Body() body: any) {
    return this.conversations.ingestMessage(businessId, Channel.TELEGRAM, String(body.message?.chat?.id), body.message?.text ?? "");
  }

  @Post("whatsapp/:businessId")
  whatsapp(@Headers("x-operatus-business-id") businessId: string, @Body() body: any) {
    const message = body.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
    return this.conversations.ingestMessage(businessId, Channel.WHATSAPP, String(message?.from), message?.text?.body ?? "");
  }
}
