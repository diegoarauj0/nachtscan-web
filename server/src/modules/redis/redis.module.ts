import { LockService } from "./services/lock.service.js";
import { REDIS_CLIENT } from "./redis.constants.js";
import { Module } from "@nestjs/common";
import { env } from "@/config/env.js";
import { Redis } from "ioredis";

const redisModule = {
  provide: REDIS_CLIENT,
  useFactory: () => {
    return new Redis({
      maxRetriesPerRequest: null,
      username: env.REDIS_USERNAME,
      password: env.REDIS_PASSWORD,
      host: env.REDIS_HOST,
      port: env.REDIS_PORT,
    });
  },
};

@Module({
  providers: [redisModule, LockService],
  exports: [REDIS_CLIENT, LockService],
})
export class RedisModule {}
