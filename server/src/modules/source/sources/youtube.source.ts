import { InterfaceBaseSource, SourceId } from "../source.type.js";
import { USER_AGENT } from "../sources.constants.js";
import { Injectable } from "@nestjs/common";
import { env } from "@/config/env.js";

@Injectable()
export class YoutubeSource implements InterfaceBaseSource {
  public readonly sourceId: SourceId = SourceId.YouTube;
  public readonly sourceName: string = "YouTube";
  public readonly site: string = "https://www.youtube.com";

  public readonly cacheExpiresInMs: number = 6 * 60 * 60 * 1000;

  public readonly profileUrl: (nickname: string) => string = (nickname) => `https://www.youtube.com/@${nickname}`;

  public onInit(): boolean {
    if (env.YOUTUBE_TOKEN === undefined) {
      throw new Error("YOUTUBE_TOKEN is not configured.");
    }

    return true;
  }

  public async scan(nickname: string): Promise<{ status: "found" | "not_found" }> {
    const headers = new Headers();

    headers.set("Accept", "application/json");
    headers.set("User-Agent", USER_AGENT);
    headers.set("Authorization", `Bearer ${env.YOUTUBE_TOKEN}`);

    const handle = nickname.startsWith("@") ? nickname : `@${nickname}`;

    const url = new URL("https://www.googleapis.com/youtube/v3/channels");

    url.searchParams.set("part", "id");
    url.searchParams.set("forHandle", handle);

    const response = await fetch(url, {
      headers: headers,
    });

    if (response.status === 404) return { status: "not_found" };

    if (response.status !== 200) {
      throw new Error(`YouTube API request failed with status ${response.status}.`);
    }

    const body = (await response.json()) as { items?: unknown[] };

    return { status: body.items !== undefined && body.items.length > 0 ? "found" : "not_found" };
  }
}
