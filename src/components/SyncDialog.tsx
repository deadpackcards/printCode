import { useEffect, useRef, useState } from "react";
import { parseEntries } from "../lib/storage";
import type { useSync } from "../lib/useSync";
import type { PrintEntry } from "../types";
import { DEFAULT_REPO, ONLINE_APP } from "../lib/github";
import { canReachGitHub } from "./SyncBar";

interface Props {
  sync: ReturnType<typeof useSync>;
  entries: PrintEntry[];
  onImport: (entries: PrintEntry[]) => void;
  onClose: () => void;
}

const input = "h-12 w-full rounded-lg border-2 border-muted/50 bg-ground px-3 text-lg";
const quiet = "h-12 rounded-lg bg-raised px-5 font-semibold hover:bg-raised/70 disabled:opacity-50";

export function SyncDialog({ sync, entries, onImport, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [repo, setRepo] = useState(DEFAULT_REPO);
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [pasted, setPasted] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => { if (!dialog.current?.open) dialog.current?.showModal(); }, []);

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    const match = repo.trim().replace(/^https:\/\/github\.com\//, "").replace(/(\.git)?\/?$/, "").match(/^([\w.-]+)\/([\w.-]+)$/);
    if (!match) return setError("Write the repository as owner/name.");
    if (!token.trim()) return setError("Paste your GitHub token.");
    setBusy(true);
    setError("");
    try {
      await sync.connect({ owner: match[1], repo: match[2], token: token.trim() });
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't connect.");
      setBusy(false);
    }
  }

  async function copy() {
    const text = JSON.stringify(entries);
    try {
      await navigator.clipboard.writeText(text);
      setNote("Copied. Paste it into the other copy of the tracker.");
    } catch {
      setPasted(text);
      setNote("Copying is blocked here. Select the text in the box and copy it.");
    }
  }

  function bringIn() {
    const { entries: found, clean } = parseEntries(pasted.trim());
    if (!clean || found.length === 0) return setNote("That isn't a list of prints. Use Copy my prints in the other copy, then paste here.");
    const known = new Set(entries.map((e) => e.id));
    const fresh = found.filter((e) => !known.has(e.id));
    onImport(fresh);
    setPasted("");
    setNote(fresh.length ? `Added ${fresh.length} ${fresh.length === 1 ? "print" : "prints"}.` : "Those prints are already here.");
  }

  return (
    <dialog ref={dialog} aria-labelledby="sync-title" onClose={onClose}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-2xl bg-panel p-6 text-ink backdrop:bg-black/70">
      <h2 id="sync-title" className="font-display text-4xl font-extrabold leading-none">Sync with GitHub</h2>
      {!canReachGitHub ? (
        <div className="mt-4">
          <p>This copy can't contact GitHub. Copy your prints below, then open the online tracker and choose Sync with GitHub there.</p>
          <a href={ONLINE_APP} target="_blank" rel="noreferrer"
            className="mt-4 inline-flex min-h-12 items-center rounded-lg bg-plate px-6 font-bold text-plate-ink hover:bg-plate-deep">
            Open the online tracker
          </a>
        </div>
      ) : sync.connection ? (
        <div className="mt-4">
          <p>Connected to <b className="wrap-anywhere">{sync.connection.owner}/{sync.connection.repo}</b>. Every change is pushed there.</p>
          <button type="button" className={`mt-4 ${quiet}`} onClick={sync.disconnect}>Disconnect this device</button>
          <p className="mt-2 text-[15px] text-muted">Your prints stay on this device and on GitHub.</p>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="mt-5">
          <label htmlFor="sync-repo" className="mb-1 block font-semibold">Repository</label>
          <input id="sync-repo" className={input} value={repo} onChange={(e) => setRepo(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} />
          <label htmlFor="sync-token" className="mb-1 mt-4 block font-semibold">GitHub token</label>
          <input id="sync-token" type="password" className={input} value={token} onChange={(e) => setToken(e.target.value)} autoComplete="off" />
          <p className="mt-1 text-[15px] text-muted">Kept in this browser and sent only to GitHub. Use a token limited to this one repository.{" "}
            <a className="underline underline-offset-4 hover:text-ink" target="_blank" rel="noreferrer"
              href="https://github.com/settings/personal-access-tokens/new?name=Print+tracker&contents=write&expires_in=366">Create a token</a>
          </p>
          {error && <p role="alert" className="mt-3 text-alert">{error}</p>}
          <button type="submit" disabled={busy} className="mt-4 h-12 rounded-lg bg-plate px-6 font-bold text-plate-ink hover:bg-plate-deep disabled:opacity-60">{busy ? "Connecting" : "Connect"}</button>
        </form>
      )}
      <div className="mt-6 border-t border-raised pt-5">
        <h3 className="text-xl font-bold">Move prints between copies</h3>
        <p className="mt-1 text-muted">Copy your prints in one copy of the tracker, then paste them into the other.</p>
        <button type="button" className={`mt-3 ${quiet}`} disabled={entries.length === 0} onClick={() => void copy()}>Copy my prints</button>
        <label htmlFor="sync-paste" className="mb-1 mt-4 block font-semibold">Paste prints</label>
        <textarea id="sync-paste" rows={2} className={`${input} h-auto py-2`} value={pasted} onChange={(e) => setPasted(e.target.value)} />
        <button type="button" className={`mt-2 ${quiet}`} disabled={!pasted.trim()} onClick={bringIn}>Add these prints</button>
        {note && <p role="status" className="mt-3">{note}</p>}
      </div>
      <div className="mt-6 flex justify-end">
        <button type="button" onClick={onClose} className="h-12 rounded-lg px-5 font-semibold text-muted hover:bg-raised hover:text-ink">Close</button>
      </div>
    </dialog>
  );
}
