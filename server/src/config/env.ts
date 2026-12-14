import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { z } from "zod";

const envFilePath = resolve(process.cwd(), ".env");

if (existsSync(envFilePath)) {
  process.loadEnvFile(envFilePath);
}

const optionalString = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : undefined));

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

  PORT: z.coerce.number().int().positive().default(3000),
  TRUST_PROXY: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),

  REDIS_HOST: z.string().min(1),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  REDIS_USERNAME: optionalString,
  REDIS_PASSWORD: optionalString,

  ENABLED_SOURCES: z
    .string()
    .default("")
    .transform((value) =>
      value
        .split(",")
        .map((source) => source.trim())
        .filter((source) => source.length > 0),
    ),

  GITHUB_TOKEN: optionalString,
  GITLAB_TOKEN: optionalString,
  CODEBERG_TOKEN: optionalString,
  DEVTO_TOKEN: optionalString,
  YOUTUBE_TOKEN: optionalString,

  OSU_CLIENT_ID: optionalString,
  OSU_CLIENT_SECRET: optionalString,

  MASTODON_CLIENT_KEY: optionalString,
  MASTODON_CLIENT_SECRET: optionalString,
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  const details = parsedEnv.error.issues
    .map((issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`)
    .join("\n");

  throw new Error(`Invalid environment variables:\n${details}`);
}

export const env = parsedEnv.data;

export type Env = typeof env;
