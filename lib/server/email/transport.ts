import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import nodemailer, { type Transporter } from "nodemailer";
import { env, isProduction } from "../env";

export type OutgoingMail = {
  to: string;
  subject: string;
  html: string;
  text: string;
  attachments?: { filename: string; content: Buffer; contentType: string }[];
};

export type SendResult = { ok: true; messageId: string } | { ok: false; code: string; permanent: boolean };

let transporter: Transporter | null = null;

function smtpTransporter(): Transporter | null {
  const e = env();
  if (!e.SMTP_HOST) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: e.SMTP_HOST,
      port: e.SMTP_PORT,
      secure: e.SMTP_SECURE,
      auth: e.SMTP_USER ? { user: e.SMTP_USER, pass: e.SMTP_PASSWORD ?? "" } : undefined,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
      // STARTTLS is mandatory, except towards a local test server.
      requireTLS: !e.SMTP_SECURE && !["127.0.0.1", "localhost"].includes(e.SMTP_HOST),
    });
  }
  return transporter;
}

/** Development fallback: messages are written to .data/outbox as .eml files. */
async function writeToOutbox(mail: OutgoingMail, from: string): Promise<SendResult> {
  const stream = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: "unix" });
  const info = await stream.sendMail({ ...mail, from });
  const dir = path.join(process.cwd(), ".data", "outbox");
  await mkdir(dir, { recursive: true });
  const file = `${new Date().toISOString().replace(/[:.]/g, "-")}-${mail.to.replace(/[^a-z0-9]/gi, "_")}.eml`;
  await writeFile(path.join(dir, file), info.message as Buffer);
  return { ok: true, messageId: `dev-outbox:${file}` };
}

function classify(error: unknown): { code: string; permanent: boolean } {
  const err = error as { code?: string; responseCode?: number };
  const responseCode = err.responseCode;
  if (responseCode && responseCode >= 500) return { code: `SMTP_${responseCode}`, permanent: true };
  if (err.code === "EAUTH") return { code: "EAUTH", permanent: true };
  if (err.code === "EENVELOPE") return { code: "EENVELOPE", permanent: true };
  return { code: err.code ?? (responseCode ? `SMTP_${responseCode}` : "UNKNOWN"), permanent: false };
}

/**
 * Sends one message. Resolves to ok only when the SMTP server accepted it
 * (or, in development without SMTP, when the .eml file was written).
 */
export async function deliver(mail: OutgoingMail): Promise<SendResult> {
  const e = env();
  const from = e.MAIL_FROM ?? (e.SMTP_USER ? e.SMTP_USER : "Mariage <no-reply@localhost>");
  const smtp = smtpTransporter();
  if (!smtp) {
    if (isProduction) return { ok: false, code: "SMTP_NOT_CONFIGURED", permanent: true };
    return writeToOutbox(mail, from);
  }
  try {
    const info = await smtp.sendMail({ ...mail, from, replyTo: e.MAIL_REPLY_TO || undefined });
    if (info.rejected && info.rejected.length > 0) return { ok: false, code: "REJECTED", permanent: true };
    return { ok: true, messageId: String(info.messageId ?? "") };
  } catch (error) {
    return { ok: false, ...classify(error) };
  }
}
