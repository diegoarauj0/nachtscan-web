import { YoutubeSource } from "./youtube.source.js";
import { SourceId } from "../source.type.js";
import { USER_AGENT } from "../sources.constants.js";
import { env } from "@/config/env.js";
import type { MockInstance } from "vitest";

describe("YoutubeSource", () => {
  let youtubeSource: YoutubeSource;
  let fetchSpy: MockInstance<typeof fetch>;

  const mockResponse = (status: number, body?: unknown) =>
    ({
      status,
      json: vi.fn().mockResolvedValue(body),
    }) as unknown as Response;

  beforeEach(() => {
    vi.resetAllMocks();

    env.YOUTUBE_TOKEN = "my-token";
    youtubeSource = new YoutubeSource();
    fetchSpy = vi.spyOn(globalThis, "fetch");
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  describe("YoutubeSource.onInit", () => {
    it("Deve retornar true quando o token estiver configurado.", () => {
      expect(youtubeSource.onInit()).toBe(true);
    });

    it("Deve lançar um erro quando YOUTUBE_TOKEN não estiver configurado.", () => {
      env.YOUTUBE_TOKEN = undefined;

      expect(() => youtubeSource.onInit()).toThrow("YOUTUBE_TOKEN is not configured.");
    });
  });

  describe("YoutubeSource.profileUrl", () => {
    it("Deve gerar a URL do perfil do YouTube corretamente.", () => {
      expect(youtubeSource.profileUrl("octocat")).toBe("https://www.youtube.com/@octocat");
    });
  });

  describe("propriedades", () => {
    it("Deve ter o sourceId e sourceName corretos.", () => {
      expect(youtubeSource.sourceId).toBe(SourceId.YouTube);
      expect(youtubeSource.sourceName).toBe("YouTube");
    });
  });

  describe("YoutubeSource.scan", () => {
    it("Deve retornar status 'found' quando a API retornar ao menos um canal.", async () => {
      fetchSpy.mockResolvedValue(mockResponse(200, { items: [{ id: "channel-id" }] }));

      const result = await youtubeSource.scan("octocat");

      expect(result).toEqual({ status: "found" });
    });

    it("Deve retornar status 'not_found' quando a API não retornar canais.", async () => {
      fetchSpy.mockResolvedValue(mockResponse(200, { items: [] }));

      const result = await youtubeSource.scan("octocat");

      expect(result).toEqual({ status: "not_found" });
    });

    it("Deve retornar status 'not_found' quando a API responder com 404.", async () => {
      fetchSpy.mockResolvedValue(mockResponse(404));

      const result = await youtubeSource.scan("octocat");

      expect(result).toEqual({ status: "not_found" });
    });

    it("Deve lançar um erro quando a API responder com um status inesperado.", async () => {
      fetchSpy.mockResolvedValue(mockResponse(500));

      await expect(youtubeSource.scan("octocat")).rejects.toThrow("YouTube API request failed with status 500.");
    });

    it("Deve chamar a API do YouTube com a URL correta, codificando o handle.", async () => {
      fetchSpy.mockResolvedValue(mockResponse(200, { items: [] }));

      await youtubeSource.scan("octo cat");

      const [input] = fetchSpy.mock.calls[0]!;

      expect(input.toString()).toBe("https://www.googleapis.com/youtube/v3/channels?part=id&forHandle=%40octo+cat");
    });

    it("Não deve duplicar o '@' quando o nickname já for um handle.", async () => {
      fetchSpy.mockResolvedValue(mockResponse(200, { items: [] }));

      await youtubeSource.scan("@octocat");

      const [input] = fetchSpy.mock.calls[0]!;

      expect(input.toString()).toBe("https://www.googleapis.com/youtube/v3/channels?part=id&forHandle=%40octocat");
    });

    it("Deve enviar os headers 'Accept', 'User-Agent' e 'Authorization' em toda requisição.", async () => {
      fetchSpy.mockResolvedValue(mockResponse(200, { items: [] }));

      await youtubeSource.scan("octocat");

      const [, options] = fetchSpy.mock.calls[0]!;
      const headers = options!.headers as Headers;

      expect(headers.get("Accept")).toBe("application/json");
      expect(headers.get("User-Agent")).toBe(USER_AGENT);
      expect(headers.get("Authorization")).toBe("Bearer my-token");
    });
  });
});
