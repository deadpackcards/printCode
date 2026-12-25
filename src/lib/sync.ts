import type { PrintEntry } from "../types";
import { readDatabase, SyncError, writeDatabase, type Connection, type Repo } from "./github";
import { mergeEntries, sameEntries } from "./merge";
import { loadEntries, newId, saveEntries } from "./storage";
import { saveToken } from "./tokenVault";

const REPO_KEY = "print-tracker:github";
const STATE_KEY = "print-tracker:sync";

interface SyncState {
  deviceId: string;
  /** What this device and GitHub last agreed on. */
  base: PrintEntry[];
  /** Uploads whose outcome is unknown because the connection dropped. */
  unconfirmed: { syncId: string; entries: PrintEntry[] }[];
}

function read<T>(key: string): T | null {
  try { return JSON.parse(localStorage.getItem(key) ?? "null") as T | null; } catch { return null; }
}
const write = (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value));

export function loadRepo(): Repo | null {
  const r = read<Repo>(REPO_KEY);
  return r?.owner && r.repo ? { owner: r.owner, repo: r.repo } : null;
}

/** Sync history is kept unless the repository changes, so unsent changes survive a token update or removal. */
export function saveRepo({ owner, repo }: Repo) {
  const name = `${owner}/${repo}`.toLowerCase();
  const old = loadRepo();
  if (old && `${old.owner}/${old.repo}`.toLowerCase() !== name) localStorage.removeItem(STATE_KEY);
  write(REPO_KEY, { owner, repo });
}

/** An earlier version kept the token in localStorage. Move it into the encrypted vault. */
export async function migrateOldToken() {
  const old = read<Partial<Connection>>(REPO_KEY);
  if (!old?.token || !old.owner || !old.repo) return;
  await saveToken(old.token);
  write(REPO_KEY, { owner: old.owner, repo: old.repo });
}

const loadState = (): SyncState => read<SyncState>(STATE_KEY) ?? { deviceId: newId(), base: [], unconfirmed: [] };

export const hasUnsentChanges = () => !sameEntries(loadState().base, loadEntries());

async function syncOnce(c: Connection, onEntries: (e: PrintEntry[]) => void) {
  const { db, sha } = await readDatabase(c);
  const state = loadState();
  // An upload that looked failed may have arrived. If so, it is what we last agreed on.
  const landed = state.unconfirmed.find((u) => u.syncId === db?.devices[state.deviceId]);
  if (landed) state.base = landed.entries;

  const local = loadEntries();
  // An emptied or recreated repository gets this device's list back instead of wiping it.
  const merged = db ? mergeEntries(state.base, local, db.entries) : local;

  if (!db || !sameEntries(merged, db.entries)) {
    const syncId = newId();
    const attempt = { syncId, entries: merged };
    state.unconfirmed = [...(landed ? [] : state.unconfirmed), attempt];
    write(STATE_KEY, state);
    try {
      await writeDatabase(
        c,
        { version: 1, updatedAt: new Date().toISOString(), entries: merged, devices: { ...db?.devices, [state.deviceId]: syncId } },
        sha,
      );
    } catch (e) {
      // GitHub answered with a refusal, so this upload definitely did not land.
      if (e instanceof SyncError && ["conflict", "access", "auth"].includes(e.kind)) {
        state.unconfirmed = state.unconfirmed.filter((u) => u !== attempt);
        write(STATE_KEY, state);
      }
      throw e;
    }
  }
  // Keep taps made while the request was running.
  const next = mergeEntries(local, loadEntries(), merged);
  write(STATE_KEY, { ...state, base: merged, unconfirmed: [] } satisfies SyncState);
  saveEntries(next);
  onEntries(next);
}

async function run(c: Connection, onEntries: (e: PrintEntry[]) => void) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await syncOnce(c, onEntries);
    } catch (e) {
      if (!(e instanceof SyncError && e.kind === "conflict") || attempt === 4) throw e;
      await new Promise((r) => setTimeout(r, 400 * 2 ** attempt + Math.random() * 400));
    }
  }
}

let queue: Promise<unknown> = Promise.resolve();

/** Gets the latest from GitHub, combines it with this device's changes, and pushes the result. */
export function syncNow(c: Connection, onEntries: (e: PrintEntry[]) => void): Promise<void> {
  const task = () => (navigator.locks ? navigator.locks.request("print-tracker-sync", () => run(c, onEntries)) : run(c, onEntries));
  const result = queue.then(task, task);
  queue = result.catch(() => {});
  return result as Promise<void>;
}
