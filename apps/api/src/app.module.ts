import { APP_GUARD } from "@nestjs/core";
import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { AiModule } from "./ai/ai.module";
import { AuditModule } from "./audit/audit.module";
import { AuthModule } from "./auth/auth.module";
import { BillingModule } from "./billing/billing.module";
import { BusinessesModule } from "./businesses/businesses.module";
import { PrismaModule } from "./common/prisma/prisma.module";
import { RealtimeModule } from "./common/realtime/realtime.module";
import { RolesGuard } from "./common/guards/roles.guard";
import { ConversationsModule } from "./conversations/conversations.module";
import { CustomersModule } from "./customers/customers.module";
import { IntegrationsModule } from "./integrations/integrations.module";
import { InventoryModule } from "./inventory/inventory.module";
import { NotificationsModule } from "./notifications/notifications.module";
import { ReportsModule } from "./reports/reports.module";
import { TasksModule } from "./tasks/tasks.module";
import { UsersModule } from "./users/users.module";
import { WebhooksModule } from "./webhooks/webhooks.module";
import { HealthModule } from "./common/health/health.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: [".env", "../../.env"] }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 180 }]),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const redisUrl = new URL(config.getOrThrow("REDIS_URL"));
        return { connection: { host: redisUrl.hostname, port: Number(redisUrl.port || 6379) } };
      }
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    BusinessesModule,
    CustomersModule,
    ConversationsModule,
    AiModule,
    IntegrationsModule,
    BillingModule,
    InventoryModule,
    TasksModule,
    ReportsModule,
    NotificationsModule,
    AuditModule,
    WebhooksModule,
    RealtimeModule,
    HealthModule
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: RolesGuard }
  ]
})
export class AppModule {}
