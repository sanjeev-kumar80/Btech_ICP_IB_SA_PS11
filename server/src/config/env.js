import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5050),
  DASHBOARD_URL: z.string().url().default("http://localhost:5173"),
  MONGO_URI: z.string().min(1).default("mongodb://127.0.0.1:27017/munim-ai"),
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
