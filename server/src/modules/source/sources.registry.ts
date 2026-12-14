import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InterfaceBaseSource, SourceId } from './source.type.js';
import { MinecraftSource } from './sources/minecraft.source.js';
import { CodebergSource } from './sources/codeberg.source.js';
import { MastodonSource } from './sources/mastodon.source.js';
import { BlueskySource } from './sources/bluesky.source.js';
import { GitlabSource } from './sources/gitlab.source.js';
import { GithubSource } from './sources/github.source.js';
import { DevToSource } from './sources/devto.source.js';
import { OsuSource } from './sources/osu.source.js';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class SourcesRegistry implements OnModuleInit {
  private readonly sources = new Map<SourceId, InterfaceBaseSource>();
  private readonly logger = new Logger(SourcesRegistry.name);
  private readonly sourcesDeactivated = new Set<SourceId>();

  constructor(
    private readonly configService: ConfigService,

    private readonly minecraftSource: MinecraftSource,
    private readonly codebergSource: CodebergSource,
    private readonly mastodonSource: MastodonSource,
    private readonly blueskySource: BlueskySource,
    private readonly githubSource: GithubSource,
    private readonly gitlabSource: GitlabSource,
    private readonly devtoSource: DevToSource,
    private readonly osuSource: OsuSource,
  ) {
    this.sources.set(this.minecraftSource.sourceId, this.minecraftSource);
    this.sources.set(this.codebergSource.sourceId, this.codebergSource);
    this.sources.set(this.mastodonSource.sourceId, this.mastodonSource);
    this.sources.set(this.blueskySource.sourceId, this.blueskySource);
    this.sources.set(this.githubSource.sourceId, this.githubSource);
    this.sources.set(this.gitlabSource.sourceId, this.gitlabSource);
    this.sources.set(this.devtoSource.sourceId, this.devtoSource);
    this.sources.set(this.osuSource.sourceId, this.osuSource);
  }

  public sourcesInArray(): InterfaceBaseSource[] {
    const sourcesInArray: InterfaceBaseSource[] = [];

    for (const source of this.sources.values()) {
      if (!this.sourcesDeactivated.has(source.sourceId)) {
        sourcesInArray.push(source);
      }
    }

    return sourcesInArray;
  }

  public sourcesAllInArray(): InterfaceBaseSource[] {
    const sourcesInArray: InterfaceBaseSource[] = [];

    for (const source of this.sources.values()) {
      sourcesInArray.push(source);
    }

    return sourcesInArray;
  }

  public get(
    sourceId: SourceId,
    includeDisabled = false,
  ): InterfaceBaseSource | null {
    const source = this.sources.get(sourceId);

    return !includeDisabled && this.sourcesDeactivated.has(sourceId)
      ? null
      : source || null;
  }

  public isDisabled(sourceId: SourceId): boolean {
    const source = this.sources.get(sourceId);

    return source === null ? false : this.sourcesDeactivated.has(sourceId);
  }

  public async onModuleInit(): Promise<void> {
    const enabledSources = new Set(
      this.configService.get<string>('ENABLED_SOURCES', '').split(','),
    );

    for (const [sourceId, source] of this.sources) {
      this.logger.log(`Loading source ${sourceId}...`);

      if (!source.onInit) {
        this.logger.log(`Source ${sourceId} loaded successfully.`);
        continue;
      }

      if (!enabledSources.has(source.sourceId)) {
        this.logger.warn(
          `Source "${source.sourceId}" is disabled by configuration.`,
        );
        this.sourcesDeactivated.add(source.sourceId);
        continue;
      }

      try {
        const result = await source.onInit();

        if (!result) {
          this.sourcesDeactivated.add(source.sourceId);
          this.logger.warn(
            `Source "${source.sourceId}" is unavailable and has been disabled.`,
          );
        }

        this.logger.log(`Source ${sourceId} loaded successfully.`);
      } catch (error) {
        this.sourcesDeactivated.add(source.sourceId);

        this.logger.warn(
          `Source "${source.sourceId}" has been disabled: ${error instanceof Error ? error.message : 'Unknown error'}`,
        );
      }
    }
  }
}
