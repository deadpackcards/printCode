import { useCallback, useEffect, useRef, useState } from "react";
import type { PrintEntry } from "../types";
import { checkRepo, type Connection } from "./github";
import { hasUnsentChanges, loadConnection, saveConnection, syncNow } from "./sync";

export type SyncStatus =
  | { state: "idle" }
  | { state: "busy" }
  | { state: "done"; at: Date }
  | { state: "error"; message: string };

const PUSH_DELAY = 1500; // a burst of taps becomes one commit

export function useSync(entries: PrintEntry[], setEntries: (e: PrintEntry[]) => void) {
  const [connection, setConnection] = useState<Connection | null>(loadConnection);
  const [isPublic, setIsPublic] = useState(false);
  const [status, setStatus] = useState<SyncStatus>({ state: "idle" });
  const latest = useRef(0);

  const sync = useCallback(async () => {
    if (!connection) return;
    const run = ++latest.current;
    const report = (s: SyncStatus) => { if (run === latest.current) setStatus(s); };
    report({ state: "busy" });
    try {
      await syncNow(connection, setEntries);
      report({ state: "done", at: new Date() });
    } catch (e) {
      report({ state: "error", message: e instanceof Error ? e.message : "Sync failed. Press Update to try again." });
    }
  }, [connection, setEntries]);

  // Get the latest when the app opens, comes back into view, or comes back online.
  useEffect(() => {
    if (!connection) return;
    void sync();
    checkRepo(connection).then((priv) => setIsPublic(!priv), () => {});
    const onShow = () => { if (document.visibilityState === "visible") void sync(); };
    document.addEventListener("visibilitychange", onShow);
    window.addEventListener("online", onShow);
    return () => {
      document.removeEventListener("visibilitychange", onShow);
      window.removeEventListener("online", onShow);
    };
  }, [connection, sync]);

  // Push after every change.
  useEffect(() => {
    if (!connection || !hasUnsentChanges()) return;
    const timer = setTimeout(() => void sync(), PUSH_DELAY);
    return () => clearTimeout(timer);
  }, [entries, connection, sync]);

  async function connect(c: Connection) {
    await checkRepo(c);
    saveConnection(c);
    setConnection(c);
  }

  function disconnect() {
    saveConnection(null);
    setConnection(null);
    setIsPublic(false);
    setStatus({ state: "idle" });
  }

  return { connection, isPublic, status, sync, connect, disconnect };
}
