import { Injectable } from "@nestjs/common";
import { PrismaService } from "../common/prisma/prisma.service";

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  board(businessId: string) {
    return this.prisma.task.findMany({ where: { businessId }, orderBy: [{ status: "asc" }, { priority: "desc" }] });
  }
}
