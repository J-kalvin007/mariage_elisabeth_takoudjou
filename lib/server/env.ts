import "server-only";
import { z } from "zod";

/**
 * Server-side environment, validated once and lazily (so `next build` does not
 * require SMTP credentials). Never import this module from a client component.
 */
const schema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL est requis"),
  APP_SECRET: z.string().min(32, "APP_SECRET doit contenir au moins 32 caractères"),
  NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  MAIL_FROM: z.string().optional(),
  MAIL_REPLY_TO: z.string().optional(),
  ADMIN_NOTIFY_EMAIL: z.string().optional(),
});

export type ServerEnv = z.infer<typeof schema>;

let cached: ServerEnv | null = null;

export function env(): ServerEnv {
  if (cached) return cached;
  const parsed = schema.safeParse({
    ...process.env,
    APP_SECRET:
      process.env.APP_SECRET ??
      (process.env.NODE_ENV !== "production" ? "dev-only-secret-change-me-dev-only-secret" : undefined),
  });
  if (!parsed.success) {
    const fields = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Configuration serveur invalide : ${fields}`);
  }
  cached = parsed.data;
  return cached;
}

export const isProduction = process.env.NODE_ENV === "production";

export function siteUrl(path = ""): string {
  const base = env().NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  return `${base}${path}`;
}
