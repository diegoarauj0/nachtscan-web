import { USER_AGENT } from "../sources.constants.js";
import { GitlabSource } from "./gitlab.source.js";
import { SourceId } from "../source.type.js";
import { env } from "@/config/env.js";
import type { MockInstance } from "vitest";

describe("GitLabSource", () => {
  let gitlabSource: GitlabSource;
  let fetchSpy: MockInstance<typeof fetch>;

  beforeEach(() => {
    vi.resetAllMocks();

    env.GITLAB_TOKEN = undefined;
    gitlabSource = new GitlabSource();
    fetchSpy = vi.spyOn(globalThis, "fetch");
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  describe("GitLabSource.onInit", () => {
    it("Deve retornar true.", () => {
      expect(gitlabSource.onInit()).toBe(true);
    });
  });

  describe("GitLabSource.profileUrl", () => {
    it("Deve gerar a URL do perfil do GitLab corretamente.", () => {
      expect(gitlabSource.profileUrl("octocat")).toBe("https://gitlab.com/octocat");
    });
  });

  describe("propriedades", () => {
    it("Deve ter o sourceId e sourceName corretos.", () => {
      expect(gitlabSource.sourceId).toBe(SourceId.GitLab);
      expect(gitlabSource.sourceName).toBe("Gitlab");
    });
  });

  describe("GitlabSource.scan", () => {
    it("Deve retornar status 'found' quando a API retornar ao menos um usuário.", async () => {
      fetchSpy.mockResolvedValue({
        status: 200,
        json: vi.fn().mockResolvedValue([{ id: 1, username: "octocat" }]),
      } as unknown as Response);

      const result = await gitlabSource.scan("octocat");

      expect(result).toEqual({ status: "found" });
    });

    it("Deve retornar status 'not_found' quando a API retornar uma lista vazia.", async () => {
      fetchSpy.mockResolvedValue({
        status: 200,
        json: vi.fn().mockResolvedValue([]),
      } as unknown as Response);

      const result = await gitlabSource.scan("octocat");

      expect(result).toEqual({ status: "not_found" });
    });

    it("Deve lançar um erro quando a API responder com um status diferente de 200.", async () => {
      fetchSpy.mockResolvedValue({ status: 500 } as unknown as Response);

      await expect(gitlabSource.scan("octocat")).rejects.toThrow("GitLab API request failed with status 500.");
    });

    it("Deve lançar um erro quando a API responder com 404 (diferente do GitHub/Bitbucket, aqui não é 'not_found').", async () => {
      fetchSpy.mockResolvedValue({ status: 404 } as unknown as Response);

      await expect(gitlabSource.scan("octocat")).rejects.toThrow("GitLab API request failed with status 404.");
    });

    it("Deve chamar a API do GitLab com a URL correta, codificando o nickname.", async () => {
      fetchSpy.mockResolvedValue({
        status: 200,
        json: vi.fn().mockResolvedValue([]),
      } as unknown as Response);

      await gitlabSource.scan("octo cat");

      expect(fetchSpy).toHaveBeenCalledWith("https://gitlab.com/api/v4/users?username=octo%20cat", expect.any(Object));
    });

    it("Deve enviar os headers 'Accept' e 'User-Agent' em toda requisição.", async () => {
      fetchSpy.mockResolvedValue({
        status: 200,
        json: vi.fn().mockResolvedValue([]),
      } as unknown as Response);

      await gitlabSource.scan("octocat");

      const [, options] = fetchSpy.mock.calls[0]!;
      const headers = options!.headers as Headers;

      expect(headers.get("Accept")).toBe("application/json");
      expect(headers.get("User-Agent")).toBe(USER_AGENT);
    });

    it("Deve incluir o header 'Authorization' quando houver um token configurado.", async () => {
      env.GITLAB_TOKEN = "my-token";
      fetchSpy.mockResolvedValue({
        status: 200,
        json: vi.fn().mockResolvedValue([]),
      } as unknown as Response);

      await gitlabSource.scan("octocat");

      const [, options] = fetchSpy.mock.calls[0]!;
      const headers = options!.headers as Headers;

      expect(headers.get("Authorization")).toBe("Bearer my-token");
    });

    it("Não deve incluir o header 'Authorization' quando não houver token configurado.", async () => {
      env.GITLAB_TOKEN = undefined;
      fetchSpy.mockResolvedValue({
        status: 200,
        json: vi.fn().mockResolvedValue([]),
      } as unknown as Response);

      await gitlabSource.scan("octocat");

      const [, options] = fetchSpy.mock.calls[0]!;
      const headers = options!.headers as Headers;

      expect(headers.get("Authorization")).toBeNull();
    });
  });
});
