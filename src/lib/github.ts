import type { PrintEntry } from "../types";
import { formatNumber, formatUSD, overallTotals } from "./calc";
import { isPrintEntry } from "./validate";

export const DB_FILE = "database.json";
export const DEFAULT_REPO = "deadpackcards/printData";
export const ONLINE_APP = "https://deadpackcards.github.io/printCode/";

export interface Repo {
  owner: string;
  repo: string;
}

export interface Connection extends Repo {
  token: string;
}

export interface Database {
  version: 1;
  updatedAt: string;
  entries: PrintEntry[];
  /** The last sync each device completed, so an interrupted upload is never counted twice. */
  devices: Record<string, string>;
}

export class SyncError extends Error {
  kind: "auth" | "access" | "conflict" | "offline" | "data" | "other";
  constructor(kind: SyncError["kind"], message: string) {
    super(message);
    this.kind = kind;
  }
}

async function call(c: Connection, path: string, init: RequestInit = {}): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(`https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}${path}`, {
      ...init,
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${c.token}`,
      },
    });
  } catch {
    throw new SyncError("offline", "Can't reach GitHub. Your changes are saved on this device and will be sent when you're back online.");
  }
  if (res.status === 401) throw new SyncError("auth", "GitHub rejected the token. It may be mistyped, expired or deleted. Choose Update token and paste a new one.");
  if (res.status === 409 || res.status === 422) throw new SyncError("conflict", "Another device is saving right now. Press Update to try again.");
  if (res.status === 429 || (res.status === 403 && res.headers.get("x-ratelimit-remaining") === "0"))
    throw new SyncError("other", "GitHub is limiting requests. Your changes are saved here. Press Update again in a few minutes.");
  if (res.status === 403) throw new SyncError("access", "This token can't save to the repository. It needs the Contents permission set to Read and write.");
  if (!res.ok && res.status !== 404) throw new SyncError("other", `GitHub had a problem (error ${res.status}). Your changes are saved here. Press Update to try again.`);
  return res;
}

/** Checks the repository is reachable. Returns whether it is private. */
export async function checkRepo(c: Connection): Promise<boolean> {
  const res = await call(c, "");
  if (res.status === 404)
    throw new SyncError("access", `Can't find ${c.owner}/${c.repo}. Check the name, and that the token is allowed to use that repository.`);
  return ((await res.json()) as { private: boolean }).private;
}

function decode(base64: string): string {
  const bytes = Uint8Array.from(atob(base64.replace(/\s/g, "")), (ch) => ch.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function encode(text: string): string {
  let bin = "";
  for (const b of new TextEncoder().encode(text)) bin += String.fromCharCode(b);
  return btoa(bin);
}

export async function readDatabase(c: Connection): Promise<{ db: Database | null; sha?: string }> {
  const res = await call(c, `/contents/${DB_FILE}`);
  if (res.status === 404) {
    await checkRepo(c); // tells a missing file apart from a missing repository
    return { db: null };
  }
  const file = (await res.json()) as { sha: string; content: string };
  try {
    const db = JSON.parse(decode(file.content)) as Database;
    if (!Array.isArray(db.entries) || !db.entries.every(isPrintEntry)) throw new Error();
    return { db: { ...db, devices: db.devices ?? {} }, sha: file.sha };
  } catch {
    // Stop rather than overwrite something we don't understand.
    throw new SyncError("data", `${DB_FILE} on GitHub can't be read, so nothing was changed. Restore an earlier version from its history on GitHub.`);
  }
}

export async function writeDatabase(c: Connection, db: Database, sha?: string): Promise<void> {
  const t = overallTotals(db.entries);
  const res = await call(c, `/contents/${DB_FILE}`, {
    method: "PUT",
    body: JSON.stringify({
      message: `Update prints: ${formatNumber(t.plates)} plates, ${formatNumber(t.units)} units, ${formatUSD(t.earnings)}`,
      content: encode(JSON.stringify(db, null, 2) + "\n"),
      sha,
    }),
  });
  if (res.status === 404) throw new SyncError("access", "This token can't save to the repository. It needs the Contents permission set to Read and write.");
}
