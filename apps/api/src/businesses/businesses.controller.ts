import { Controller, Get, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { BusinessesService } from "./businesses.service";

@ApiTags("businesses")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("businesses")
export class BusinessesController {
  constructor(private readonly businesses: BusinessesService) {}

  @Get()
  list(@CurrentUser() user: CurrentUser) {
    return this.businesses.listForUser(user.sub);
  }
}
