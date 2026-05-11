import { z } from "zod";

const envSchema = z.object({
  MONGO_URI: z.string().min(1),
  NEXTAUTH_SECRET: z.string().min(16),
  NEXTAUTH_URL: z.string().url().optional(),
  AUTH_TRUST_HOST: z.string().optional(),
  APP_VERSION: z.string().optional().default("dev"),
  APP_BUILD_ID: z.string().optional().default("local"),
  APP_GIT_COMMIT: z.string().optional().default("unknown"),
  METRICS_TOKEN: z.string().optional().default(""),
  METRICS_TOKENS: z.string().optional().default(""),
  GOOGLE_GENERATIVE_AI_API_KEY: z.string().min(1),
  GEMINI_MODEL: z.string().default("gemini-2.5-flash"),
  UNSPLASH_ACCESS_KEY: z.string().min(1),
});

export const env = envSchema.parse({
  MONGO_URI: process.env.MONGO_URI,
  NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET,
  NEXTAUTH_URL: process.env.NEXTAUTH_URL,
  AUTH_TRUST_HOST: process.env.AUTH_TRUST_HOST,
  APP_VERSION: process.env.APP_VERSION,
  APP_BUILD_ID: process.env.APP_BUILD_ID,
  APP_GIT_COMMIT: process.env.APP_GIT_COMMIT,
  METRICS_TOKEN: process.env.METRICS_TOKEN,
  METRICS_TOKENS: process.env.METRICS_TOKENS,
  GOOGLE_GENERATIVE_AI_API_KEY: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
  GEMINI_MODEL: process.env.GEMINI_MODEL,
  UNSPLASH_ACCESS_KEY: process.env.UNSPLASH_ACCESS_KEY,
});
