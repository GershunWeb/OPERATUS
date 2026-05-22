import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { IntegrationType } from "@prisma/client";
import { IsEnum, IsString } from "class-validator";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { IntegrationsService } from "./integrations.service";

class ConnectIntegrationDto {
  @IsEnum(IntegrationType)
  type!: IntegrationType;

  @IsString()
  provider!: string;
}

@ApiTags("integrations")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("integrations")
export class IntegrationsController {
  constructor(private readonly integrations: IntegrationsService) {}

  @Get()
  list(@CurrentUser() user: CurrentUser) {
    return this.integrations.list(user.businessId!);
  }

  @Post("connect")
  connect(@CurrentUser() user: CurrentUser, @Body() dto: ConnectIntegrationDto) {
    return this.integrations.connect(user.businessId!, dto.type, dto.provider);
  }
}
