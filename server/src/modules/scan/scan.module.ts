import { SourceScanRepository } from '../source/repositories/sourceScan.repository.js';
import { SourcesProcessor } from '../source/processors/sources.processor.js';
import { ScanRepository } from './repositories/scan.repository.js';
import { ScanController } from './controllers/scan.controller.js';
import { LockService } from '../redis/services/lock.service.js';
import { QUEUES_CONSTANTS } from '../queue/queue.constants.js';
import { SourceModule } from '../source/source.module.js';
import { ScanService } from './services/scan.service.js';
import { RedisModule } from '../redis/redis.module.js';
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';

@Module({
  imports: [
    BullModule.registerQueue({ name: QUEUES_CONSTANTS.SOURCES }),
    RedisModule,
    SourceModule,
  ],
  controllers: [ScanController],
  providers: [
    ScanService,
    ScanRepository,
    SourcesProcessor,
    SourceScanRepository,
    LockService,
  ],
})
export class ScanModule {}
