import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { posterFingerprint } from "@/lib/poster-fingerprint";
import type { EventSettings } from "@/lib/validation/event";

export type PosterStatus = "up_to_date" | "outdated" | "missing";

export async function posterStatus(settings: EventSettings): Promise<PosterStatus> {
  try {
    const meta = JSON.parse(await readFile(path.join(process.cwd(), "private", "invitation.json"), "utf8")) as { fingerprint?: string };
    return meta.fingerprint === posterFingerprint(settings) ? "up_to_date" : "outdated";
  } catch {
    return "missing";
  }
}
