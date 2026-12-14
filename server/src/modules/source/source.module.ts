import { SourceScanRepository } from './repositories/sourceScan.repository.js';
import { SourcesProcessor } from './processors/sources.processor.js';
import { SourcesQueueEvents } from './sources.QueueEvents.js';
import { SourcesRegistry } from './sources.registry.js';
import { RedisModule } from '../redis/redis.module.js';
import { Module } from '@nestjs/common';
import sources from './sources/sources.js';

@Module({
  imports: [RedisModule],
  providers: [
    ...sources,
    SourceScanRepository,
    SourcesProcessor,
    SourcesRegistry,
    SourcesQueueEvents,
  ],
  exports: [SourceScanRepository, SourcesRegistry, SourcesQueueEvents],
})
export class SourceModule {}
