import type { PrintEntry } from "../types";
import { isPrintEntry } from "./validate";

export const ENTRIES_KEY = "print-tracker:entries";
const BACKUP_KEY = "print-tracker:unreadable-backup";
const VIEW_KEY = "print-tracker:compact";

export function parseEntries(raw: string | null): { entries: PrintEntry[]; clean: boolean } {
  if (!raw) return { entries: [], clean: true };
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return { entries: [], clean: false };
    const entries = data.filter(isPrintEntry);
    return { entries, clean: entries.length === data.length };
  } catch {
    return { entries: [], clean: false };
  }
}

export function loadEntries(): PrintEntry[] {
  try {
    const raw = localStorage.getItem(ENTRIES_KEY);
    const { entries, clean } = parseEntries(raw);
    // Never destroy data that couldn't be read: the next save overwrites the main key.
    if (!clean && raw) localStorage.setItem(BACKUP_KEY, raw);
    return entries;
  } catch {
    return [];
  }
}

/** Returns false when the browser refuses to store data. */
export function saveEntries(entries: PrintEntry[]): boolean {
  try {
    const next = JSON.stringify(entries);
    if (localStorage.getItem(ENTRIES_KEY) !== next) localStorage.setItem(ENTRIES_KEY, next);
    return true;
  } catch {
    return false;
  }
}

export function loadCompact(): boolean {
  try { return localStorage.getItem(VIEW_KEY) === "1"; } catch { return false; }
}

export function saveCompact(on: boolean) {
  try { localStorage.setItem(VIEW_KEY, on ? "1" : "0"); } catch { /* preference only */ }
}

export function newId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}
