import { XboxSource } from "./xbox.source.js";
import { SourceId } from "../source.type.js";
import { USER_AGENT } from "../sources.constants.js";
import type { MockInstance } from "vitest";

describe("XboxSource", () => {
  let xboxSource: XboxSource;
  let fetchSpy: MockInstance<typeof fetch>;

  beforeEach(() => {
    vi.resetAllMocks();

    xboxSource = new XboxSource();
    fetchSpy = vi.spyOn(globalThis, "fetch");
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  describe("XboxSource.onInit", () => {
    it("Deve retornar true.", () => {
      expect(xboxSource.onInit()).toBe(true);
    });
  });

  describe("XboxSource.profileUrl", () => {
    it("Deve gerar a URL do perfil do Xbox corretamente.", () => {
      expect(xboxSource.profileUrl("octocat")).toBe("https://www.xbox.com/en-US/play/user/octocat");
    });
  });

  describe("propriedades", () => {
    it("Deve ter o sourceId e sourceName corretos.", () => {
      expect(xboxSource.sourceId).toBe(SourceId.Xbox);
      expect(xboxSource.sourceName).toBe("Xbox");
    });
  });

  describe("XboxSource.scan", () => {
    it("Deve retornar status 'found' quando a API responder com 200.", async () => {
      fetchSpy.mockResolvedValue({ status: 200 } as unknown as Response);

      const result = await xboxSource.scan("octocat");

      expect(result).toEqual({ status: "found" });
    });

    it("Deve retornar status 'not_found' quando a API responder com 400.", async () => {
      fetchSpy.mockResolvedValue({ status: 400 } as unknown as Response);

      const result = await xboxSource.scan("octocat");

      expect(result).toEqual({ status: "not_found" });
    });

    it("Deve lançar um erro quando a API responder com um status inesperado.", async () => {
      fetchSpy.mockResolvedValue({ status: 500 } as unknown as Response);

      await expect(xboxSource.scan("octocat")).rejects.toThrow("PlayerDB Xbox API request failed with status 500.");
    });

    it("Deve chamar a API do PlayerDB com a URL correta, codificando o nickname.", async () => {
      fetchSpy.mockResolvedValue({ status: 200 } as unknown as Response);

      await xboxSource.scan("octo cat");

      expect(fetchSpy).toHaveBeenCalledWith("https://playerdb.co/api/player/xbox/octo%20cat", expect.any(Object));
    });

    it("Deve enviar os headers 'Accept' e 'User-Agent' em toda requisição.", async () => {
      fetchSpy.mockResolvedValue({ status: 200 } as unknown as Response);

      await xboxSource.scan("octocat");

      const [, options] = fetchSpy.mock.calls[0]!;
      const headers = options!.headers as Headers;

      expect(headers.get("Accept")).toBe("application/json");
      expect(headers.get("User-Agent")).toBe(USER_AGENT);
    });
  });
});
