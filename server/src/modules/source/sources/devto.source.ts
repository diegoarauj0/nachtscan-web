import { InterfaceBaseSource, SourceId } from "../source.type.js";
import { USER_AGENT } from "../sources.constants.js";
import { Injectable } from "@nestjs/common";
import { env } from "@/config/env.js";

@Injectable()
export class DevToSource implements InterfaceBaseSource {
  public readonly sourceId: SourceId = SourceId.DevTo;
  public readonly sourceName: string = "Dev.to";
  public readonly site: string = "https://dev.to";

  public readonly cacheExpiresInMs: number = 12 * 60 * 60 * 1000;

  public readonly profileUrl: (nickname: string) => string = (nickname) => `https://dev.to/${nickname}`;

  public onInit(): boolean {
    return true;
  }

  public async scan(nickname: string): Promise<{ status: "found" | "not_found" }> {
    const headers = new Headers();

    headers.set("Accept", "application/vnd.forem.api-v1+json");
    headers.set("User-Agent", USER_AGENT);

    const token = env.DEVTO_TOKEN;
    if (token !== undefined) headers.set("api-key", token);

    const url = `https://dev.to/api/users/by_username?url=${encodeURIComponent(nickname)}`;

    const response = await fetch(url, {
      headers: headers,
    });

    if (response.status === 200) return { status: "found" };
    if (response.status === 404) return { status: "not_found" };

    throw new Error(`Dev.to API request failed with status ${response.status}.`);
  }
}
