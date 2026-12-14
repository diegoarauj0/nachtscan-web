import { InterfaceBaseSource, SourceId } from "../source.type.js";
import { USER_AGENT } from "../sources.constants.js";
import { Injectable } from "@nestjs/common";

@Injectable()
export class HytaleSource implements InterfaceBaseSource {
  public readonly sourceId: SourceId = SourceId.Hytale;
  public readonly sourceName: string = "Hytale";
  public readonly site: string = "https://hytale.com";

  public readonly cacheExpiresInMs: number = 3 * 60 * 60 * 1000;

  public readonly profileUrl: (nickname: string) => string = (nickname) =>
    `https://hytaletracker.org/player/${nickname}`;

  public onInit(): boolean {
    return true;
  }

  public async scan(nickname: string): Promise<{ status: "found" | "not_found" }> {
    const headers = new Headers();

    headers.set("Accept", "application/json");
    headers.set("User-Agent", USER_AGENT);

    const url = `https://playerdb.co/api/player/hytale/${encodeURIComponent(nickname)}`;

    const response = await fetch(url, {
      headers: headers,
    });

    if (response.status === 200) return { status: "found" };
    if (response.status === 400) return { status: "not_found" };

    throw new Error(`PlayerDB Hytale API request failed with status ${response.status}.`);
  }
}
