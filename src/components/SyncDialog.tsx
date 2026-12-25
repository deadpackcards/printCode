import { useEffect, useRef, useState } from "react";
import { DEFAULT_REPO, ONLINE_APP } from "../lib/github";
import type { useSync } from "../lib/useSync";
import type { PrintEntry } from "../types";
import { Eye, EyeOff } from "./Icons";
import { MovePrints } from "./MovePrints";
import { input, quiet } from "./styles";
import { canReachGitHub, Spinner } from "./SyncBar";

interface Props {
  sync: ReturnType<typeof useSync>;
  entries: PrintEntry[];
  onImport: (entries: PrintEntry[]) => void;
  onClose: () => void;
}

const NEW_TOKEN_URL = "https://github.com/settings/personal-access-tokens/new?name=Print+tracker&contents=write&expires_in=366";

function TokenForm({ sync, onSaved }: { sync: Props["sync"]; onSaved: () => void }) {
  const [repo, setRepo] = useState(sync.repo ? `${sync.repo.owner}/${sync.repo.repo}` : DEFAULT_REPO);
  const [token, setToken] = useState("");
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => field.current?.focus(), []);

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    const clean = token.trim();
    const match = repo.trim().replace(/^https:\/\/github\.com\//, "").replace(/(\.git)?\/?$/, "").match(/^([\w.-]+)\/([\w.-]+)$/);
    if (!clean || !/^[\x21-\x7e]+$/.test(clean)) {
      setError(clean ? "That doesn't look like a token. Copy it from GitHub again." : "Paste your GitHub token first.");
      field.current?.focus();
      return;
    }
    if (!match) return setError("Write the repository as owner/name.");
    setBusy(true);
    setVisible(false);
    setError("");
    try {
      await sync.saveAndConnect({ owner: match[1], repo: match[2] }, clean);
      setToken("");
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't connect.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="mt-5">
      <label htmlFor="sync-token" className="mb-1 block font-semibold">GitHub Personal Access Token</label>
      <div className="relative">
        <input ref={field} id="sync-token" type={visible ? "text" : "password"} className={`${input} pr-14`} value={token}
          placeholder="Paste your token here (github_pat_...)" onChange={(e) => { setToken(e.target.value); setError(""); }}
          autoComplete="off" autoCapitalize="none" spellCheck={false} aria-invalid={!!error} aria-describedby={error ? "token-error" : "token-help"} />
        <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? "Hide token" : "Show token"} aria-pressed={visible}
          className="absolute inset-y-0 right-0 grid w-13 place-items-center rounded-lg text-muted hover:text-ink">
          {visible ? <EyeOff /> : <Eye />}
        </button>
      </div>
      <p id="token-help" className="mt-1 text-[15px] text-muted">
        Don't have one? <a className="underline underline-offset-4 hover:text-ink" target="_blank" rel="noreferrer" href={NEW_TOKEN_URL}>Create a token</a>, and give it access to only the repository below.
      </p>
      {error && <p id="token-error" role="alert" className="mt-2 text-alert">{error}</p>}
      <label htmlFor="sync-repo" className="mb-1 mt-4 block font-semibold">Repository</label>
      <input id="sync-repo" className={input} value={repo} onChange={(e) => setRepo(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} />
      <button type="submit" disabled={busy} className="mt-5 inline-flex h-12 items-center gap-2 rounded-lg bg-plate px-6 font-bold text-plate-ink hover:bg-plate-deep disabled:opacity-60">
        {busy && <Spinner />}
        {busy ? "Checking token" : "Save and connect"}
      </button>
      <p className="mt-3 text-[15px] text-muted">The token is encrypted in this browser, sent only to GitHub, and can't be shown again after you save it.</p>
    </form>
  );
}

export function SyncDialog({ sync, entries, onImport, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [replacing, setReplacing] = useState(false);

  useEffect(() => { if (!dialog.current?.open) dialog.current?.showModal(); }, []);

  return (
    <dialog ref={dialog} aria-labelledby="sync-title" onClose={onClose}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-2xl bg-panel p-6 text-ink backdrop:bg-black/70">
      <h2 id="sync-title" className="font-display text-4xl font-extrabold leading-none">{canReachGitHub ? "Sync with GitHub" : "Move my prints"}</h2>
      {!canReachGitHub ? (
        <p className="mt-3">
          Copy your prints here, then paste them into your <a href={ONLINE_APP} target="_blank" rel="noreferrer" className="underline underline-offset-4">online tracker</a>.
        </p>
      ) : sync.ready && !replacing ? (
        <div className="mt-4">
          <p>{sync.connected ? "Connected to" : "GitHub rejected the saved token for"} <b className="wrap-anywhere">{sync.repo?.owner}/{sync.repo?.repo}</b>.</p>
          <p className="mt-1 text-muted">A token is saved on this device. It can be replaced or removed, but not shown.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" className={quiet} onClick={() => setReplacing(true)}>Update token</button>
            <button type="button" className={`${quiet} text-alert`} onClick={() => void sync.disconnect()}>Remove token</button>
          </div>
        </div>
      ) : (
        <TokenForm sync={sync} onSaved={onClose} />
      )}
      <MovePrints entries={entries} onImport={onImport} />
      <div className="mt-6 flex justify-end">
        <button type="button" onClick={onClose} className="h-12 rounded-lg px-5 font-semibold text-muted hover:bg-raised hover:text-ink">Close</button>
      </div>
    </dialog>
  );
}
