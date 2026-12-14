import "@/config/env.js";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { QueueModule } from "./modules/queue/queue.module.js";
import { ScanModule } from "./modules/scan/scan.module.js";
import { APP_GUARD } from "@nestjs/core";
import { Module } from "@nestjs/common";

const throttler = ThrottlerModule.forRoot({
  throttlers: [{ limit: 20, ttl: 60000 }],
});

const throttlerGuardProvider = {
  provide: APP_GUARD,
  useClass: ThrottlerGuard,
};

@Module({
  imports: [throttler, QueueModule, ScanModule],
  providers: [throttlerGuardProvider],
})
export class AppModule {}
