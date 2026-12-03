import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5050),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
  DASHBOARD_URL: z.string().url().default("http://localhost:5174"),
  CLIENT_URL: z.string().url().default("http://localhost:5175"),
  CORS_ORIGINS: z.string().default(""),
  REDIS_URL: z.union([z.string().url(), z.literal("")]).default(""),
  MONGO_URI: z.string().min(1).default("mongodb://127.0.0.1:27017/munim-ai"),
  OLLAMA_URL: z.string().url().default("http://127.0.0.1:11434"),
  OLLAMA_MODEL: z.string().trim().default("qwen2.5:7b"),
  STT_URL: z.string().url().default("http://127.0.0.1:8000/transcribe"),
  STT_MODEL: z.string().trim().default("small"),
  AUDIO_RETENTION_DAYS: z.coerce.number().int().positive().default(30),
  WA_SESSION_DIR: z.string().default("./.wwebjs_auth"),
  MAX_AUDIO_SECONDS: z.coerce.number().positive().max(300).default(60),
  AUTH_JWT_SECRET: z.string().min(32, "AUTH_JWT_SECRET must be at least 32 characters").optional()
}).superRefine((values, ctx) => {
  if (values.NODE_ENV === "production" && !values.AUTH_JWT_SECRET) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["AUTH_JWT_SECRET"],
      message: "AUTH_JWT_SECRET is required in production"
    });
  }
});

const parsedEnv = envSchema.parse(process.env);

export const env = {
  ...parsedEnv,
  AUTH_JWT_SECRET: parsedEnv.AUTH_JWT_SECRET || "munim-local-development-secret-only"
};
