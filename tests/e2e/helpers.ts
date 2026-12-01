import { createServer, type Server } from "node:net";
import { expect, type Page } from "@playwright/test";
import postgres from "postgres";

export const ADMIN_EMAIL = "admin-e2e@example.test";
export const DB_URL = "postgresql://postgres:postgres@127.0.0.1:5433/postgres";

export function sql() {
  return postgres(DB_URL, { max: 1, onnotice: () => {} });
}

/** Removes everything the end-to-end tests create. */
export async function cleanup() {
  const db = sql();
  await db`delete from guests where email like '%@e2e.test'`;
  await db`delete from admins where email = ${ADMIN_EMAIL}`;
  await db`delete from rate_limits`;
  await db.end();
}

export type Received = { to: string; raw: string };

/** Minimal SMTP server that accepts and keeps every message. */
export async function startMailbox(port = 2526) {
  const messages: Received[] = [];
  const server: Server = createServer((socket) => {
    let buffer = "";
    let inData = false;
    let to = "";
    socket.setEncoding("utf8");
    socket.write("220 test ESMTP\r\n");
    socket.on("data", (chunk) => {
      buffer += chunk;
      for (;;) {
        if (inData) {
          const end = buffer.indexOf("\r\n.\r\n");
          if (end < 0) return;
          messages.push({ to, raw: buffer.slice(0, end) });
          buffer = buffer.slice(end + 5);
          inData = false;
          socket.write("250 OK\r\n");
          continue;
        }
        const eol = buffer.indexOf("\r\n");
        if (eol < 0) return;
        const line = buffer.slice(0, eol);
        buffer = buffer.slice(eol + 2);
        const verb = line.split(" ")[0].toUpperCase();
        if (verb === "RCPT") to = line.match(/<(.+)>/)?.[1] ?? "";
        if (verb === "DATA") {
          inData = true;
          socket.write("354 End with .\r\n");
        } else if (verb === "QUIT") socket.end("221 Bye\r\n");
        else socket.write("250 OK\r\n");
      }
    });
    socket.on("error", () => {});
  });
  await new Promise<void>((resolve) => server.listen(port, "127.0.0.1", resolve));
  return {
    messages,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

/** Decodes quoted-printable bodies and extracts the personal link. */
export function personalLink(raw: string): string {
  const decoded = raw.replace(/=\r\n/g, "").replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
  const base64 = [...raw.matchAll(/Content-Transfer-Encoding: base64\r\n[^]*?\r\n\r\n([A-Za-z0-9+/=\r\n]+)/g)]
    .map((m) => Buffer.from(m[1], "base64").toString("utf8"))
    .join("\n");
  const link = `${decoded}\n${base64}`.match(/\/r\/[A-Za-z0-9_-]{43}/)?.[0];
  expect(link, "lien personnel présent dans l'email").toBeTruthy();
  return link!;
}

export async function skipIntro(page: Page) {
  await page.addInitScript(() => sessionStorage.setItem("wed-intro", "1"));
}

export function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}
