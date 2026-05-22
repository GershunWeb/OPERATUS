import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { IsInt, IsString, Min } from "class-validator";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { BillingService } from "./billing.service";

class CreateInvoiceDto {
  @IsString()
  customerId!: string;
  @IsInt()
  @Min(1)
  amountCents!: number;
  @IsString()
  currency!: string;
  @IsString()
  description!: string;
}

@ApiTags("billing")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("billing")
export class BillingController {
  constructor(private readonly billing: BillingService) {}

  @Get("summary")
  summary(@CurrentUser() user: CurrentUser) {
    return this.billing.summary(user.businessId!);
  }

  @Post("invoices")
  createInvoice(@CurrentUser() user: CurrentUser, @Body() dto: CreateInvoiceDto) {
    return this.billing.createInvoice(user.businessId!, dto.customerId, dto.amountCents, dto.currency, dto.description);
  }
}
