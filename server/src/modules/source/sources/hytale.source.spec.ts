import { HytaleSource } from "./hytale.source.js";
import { SourceId } from "../source.type.js";
import { USER_AGENT } from "../sources.constants.js";
import type { MockInstance } from "vitest";

describe("HytaleSource", () => {
  let hytaleSource: HytaleSource;
  let fetchSpy: MockInstance<typeof fetch>;

  beforeEach(() => {
    vi.resetAllMocks();

    hytaleSource = new HytaleSource();
    fetchSpy = vi.spyOn(globalThis, "fetch");
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  describe("HytaleSource.onInit", () => {
    it("Deve retornar true.", () => {
      expect(hytaleSource.onInit()).toBe(true);
    });
  });

  describe("HytaleSource.profileUrl", () => {
    it("Deve gerar a URL do perfil do Hytale corretamente.", () => {
      expect(hytaleSource.profileUrl("octocat")).toBe("https://hytaletracker.org/player/octocat");
    });
  });

  describe("propriedades", () => {
    it("Deve ter o sourceId e sourceName corretos.", () => {
      expect(hytaleSource.sourceId).toBe(SourceId.Hytale);
      expect(hytaleSource.sourceName).toBe("Hytale");
    });
  });

  describe("HytaleSource.scan", () => {
    it("Deve retornar status 'found' quando a API responder com 200.", async () => {
      fetchSpy.mockResolvedValue({ status: 200 } as unknown as Response);

      const result = await hytaleSource.scan("octocat");

      expect(result).toEqual({ status: "found" });
    });

    it("Deve retornar status 'not_found' quando a API responder com 400.", async () => {
      fetchSpy.mockResolvedValue({ status: 400 } as unknown as Response);

      const result = await hytaleSource.scan("octocat");

      expect(result).toEqual({ status: "not_found" });
    });

    it("Deve lançar um erro quando a API responder com um status inesperado.", async () => {
      fetchSpy.mockResolvedValue({ status: 500 } as unknown as Response);

      await expect(hytaleSource.scan("octocat")).rejects.toThrow("PlayerDB Hytale API request failed with status 500.");
    });

    it("Deve chamar a API do PlayerDB com a URL correta, codificando o nickname.", async () => {
      fetchSpy.mockResolvedValue({ status: 200 } as unknown as Response);

      await hytaleSource.scan("octo cat");

      expect(fetchSpy).toHaveBeenCalledWith("https://playerdb.co/api/player/hytale/octo%20cat", expect.any(Object));
    });

    it("Deve enviar os headers 'Accept' e 'User-Agent' em toda requisição.", async () => {
      fetchSpy.mockResolvedValue({ status: 200 } as unknown as Response);

      await hytaleSource.scan("octocat");

      const [, options] = fetchSpy.mock.calls[0]!;
      const headers = options!.headers as Headers;

      expect(headers.get("Accept")).toBe("application/json");
      expect(headers.get("User-Agent")).toBe(USER_AGENT);
    });
  });
});
