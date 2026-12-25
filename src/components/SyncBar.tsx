import { DB_FILE, ONLINE_APP } from "../lib/github";
import type { useSync } from "../lib/useSync";

/** The copy on claude.ai runs inside a frame that isn't allowed to contact GitHub. */
export const canReachGitHub = window.self === window.top && !(window as { claude?: unknown }).claude;

interface Props {
  sync: ReturnType<typeof useSync>;
  onOpenSetup: () => void;
}

const primary = "inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-ink px-6 font-bold text-ground hover:bg-muted disabled:opacity-70";
const secondary = "h-12 flex-1 whitespace-nowrap rounded-lg bg-raised px-5 font-semibold hover:bg-raised/70 disabled:opacity-50 sm:flex-none";
const link = "py-1 underline underline-offset-4 hover:text-ink";

export const Spinner = () => (
  <svg viewBox="0 0 24 24" aria-hidden className="size-5 animate-spin motion-reduce:animate-none" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round">
    <path d="M12 3a9 9 0 109 9" />
  </svg>
);

export function SyncBar({ sync, onOpenSetup }: Props) {
  const { repo, ready, connected, status, isPublic, sessionOnly } = sync;

  if (!canReachGitHub)
    return (
      <div className="mt-6 rounded-xl border-2 border-plate bg-panel p-4">
        <p className="text-lg font-bold">This copy can't sync</p>
        <p className="mt-1 text-muted">Pages on claude.ai aren't allowed to contact GitHub, so there is nowhere to enter a token here. Sync works in your online tracker.</p>
        <div className="mt-3 flex flex-wrap gap-3">
          <a href={ONLINE_APP} target="_blank" rel="noreferrer" className={primary}>Open the online tracker</a>
          <button type="button" className={secondary} onClick={onOpenSetup}>Move my prints there</button>
        </div>
      </div>
    );

  const busy = status.state === "busy";
  const run = () => (ready ? void sync.sync() : onOpenSetup());
  const text =
    busy ? "Syncing with GitHub"
    : status.state === "done" ? `Synced successfully. Saved to GitHub at ${status.at.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`
    : status.state === "error" ? status.message
    : ready ? "Ready to sync"
    : "Your prints are saved on this device only. Add a GitHub token to sync them.";

  return (
    <section aria-label="GitHub sync" className="mt-6 rounded-xl bg-panel p-4">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="min-w-0 flex-1 basis-64">
          <p data-testid="connection" className="flex items-center gap-2 text-lg font-bold">
            <span aria-hidden className={`size-3 shrink-0 rounded-full ${connected ? "bg-plate" : "border-2 border-muted"}`} />
            GitHub {connected ? "connected" : "disconnected"}
          </p>
          <p role="status" data-testid="sync-status" className={status.state === "error" ? "text-alert" : "text-muted"}>{text}</p>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <button type="button" className={`${primary} w-full sm:w-auto`} disabled={busy} aria-busy={busy} onClick={run}>
            {busy && <Spinner />}
            {busy ? "Syncing" : "Sync with GitHub"}
          </button>
          {ready && (
            <>
              <button type="button" className={secondary} disabled={busy} onClick={run} title="Send this device's changes to GitHub">Update</button>
              <button type="button" className={secondary} disabled={busy} onClick={run} title="Get the latest from your other devices">Refresh</button>
            </>
          )}
        </div>
      </div>
      <p className="mt-2 flex flex-wrap gap-x-5 text-[15px] text-muted">
        <button type="button" onClick={onOpenSetup} className={link}>{ready ? "Update or remove token" : "Add GitHub token"}</button>
        {ready && repo && (
          <a href={`https://github.com/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.repo)}/commits/HEAD/${DB_FILE}`}
            target="_blank" rel="noreferrer" className={link}>History on GitHub</a>
        )}
      </p>
      {sessionOnly && <p className="mt-2 text-alert">This browser has no secure storage, so you'll need to enter the token again after closing the page.</p>}
      {isPublic && repo && <p className="mt-2 text-alert">{repo.repo} is a public repository, so anyone can see your earnings. Make it private in its GitHub settings.</p>}
    </section>
  );
}
