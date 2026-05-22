import { Controller, Get, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { InventoryService } from "./inventory.service";

@ApiTags("inventory")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("inventory")
export class InventoryController {
  constructor(private readonly inventory: InventoryService) {}

  @Get("low-stock")
  lowStock(@CurrentUser() user: CurrentUser) {
    return this.inventory.lowStock(user.businessId!);
  }

  @Post("purchase-suggestions")
  suggest(@CurrentUser() user: CurrentUser) {
    return this.inventory.createPurchaseSuggestions(user.businessId!);
  }
}
