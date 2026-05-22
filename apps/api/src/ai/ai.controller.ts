import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { IsString } from "class-validator";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { AiService } from "./ai.service";

class OperatorPromptDto {
  @IsString()
  prompt!: string;
}

@ApiTags("ai")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("ai")
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Post("operator")
  run(@CurrentUser() user: CurrentUser, @Body() dto: OperatorPromptDto) {
    return this.ai.runOperator(user.businessId!, dto.prompt);
  }
}
