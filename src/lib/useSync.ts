import { useCallback, useEffect, useRef, useState } from "react";
import type { PrintEntry } from "../types";
import { checkRepo, SyncError, type Repo } from "./github";
import { hasUnsentChanges, loadRepo, migrateOldToken, saveRepo, syncNow } from "./sync";
import { loadToken, removeToken, saveToken } from "./tokenVault";

export type SyncStatus =
  | { state: "idle" }
  | { state: "busy" }
  | { state: "done"; at: Date }
  | { state: "error"; message: string; tokenRejected: boolean };

const PUSH_DELAY = 1500; // a burst of taps becomes one commit

const failure = (e: unknown): SyncStatus => ({
  state: "error",
  message: e instanceof SyncError ? e.message : "Sync failed. Your changes are saved on this device. Try again.",
  tokenRejected: e instanceof SyncError && e.kind === "auth",
});

export function useSync(entries: PrintEntry[], setEntries: (e: PrintEntry[]) => void) {
  const [repo, setRepo] = useState<Repo | null>(loadRepo);
  // Only whether a token exists. The token itself never enters the interface's state.
  const [hasToken, setHasToken] = useState<boolean | null>(null);
  const [sessionOnly, setSessionOnly] = useState(false);
  const [isPublic, setIsPublic] = useState(false);
  const [status, setStatus] = useState<SyncStatus>({ state: "idle" });
  const latest = useRef(0);
  const ready = hasToken === true && repo !== null;

  useEffect(() => {
    void migrateOldToken().then(loadToken).then((t) => setHasToken(t !== null));
  }, []);

  const sync = useCallback(async () => {
    if (!repo) return;
    const run = ++latest.current;
    const report = (s: SyncStatus) => { if (run === latest.current) setStatus(s); };
    report({ state: "busy" });
    const token = await loadToken();
    if (!token) {
      report({ state: "idle" });
      setHasToken(false);
      return;
    }
    try {
      await syncNow({ ...repo, token }, setEntries);
      report({ state: "done", at: new Date() });
    } catch (e) {
      report(failure(e));
    }
  }, [repo, setEntries]);

  // Get the latest when the app opens, comes back into view, or comes back online.
  useEffect(() => {
    if (!ready) return;
    void sync();
    const onShow = () => { if (document.visibilityState === "visible") void sync(); };
    document.addEventListener("visibilitychange", onShow);
    window.addEventListener("online", onShow);
    return () => {
      document.removeEventListener("visibilitychange", onShow);
      window.removeEventListener("online", onShow);
    };
  }, [ready, sync]);

  // Push after every change.
  useEffect(() => {
    if (!ready || !hasUnsentChanges()) return;
    const timer = setTimeout(() => void sync(), PUSH_DELAY);
    return () => clearTimeout(timer);
  }, [entries, ready, sync]);

  /** Checks the token with GitHub first, so a bad one never replaces a working one. */
  async function saveAndConnect(next: Repo, token: string) {
    const isPrivate = await checkRepo({ ...next, token });
    setSessionOnly(!(await saveToken(token)));
    saveRepo(next);
    setIsPublic(!isPrivate);
    setStatus({ state: "idle" });
    setHasToken(true);
    setRepo({ ...next }); // a new object, so a sync starts even when only the token changed
  }

  async function disconnect() {
    await removeToken();
    latest.current++; // ignore the result of a sync already under way
    setHasToken(false);
    setSessionOnly(false);
    setIsPublic(false);
    setStatus({ state: "idle" });
  }

  const connected = ready && !(status.state === "error" && status.tokenRejected);
  return { repo, hasToken, ready, connected, sessionOnly, isPublic, status, sync, saveAndConnect, disconnect };
}
