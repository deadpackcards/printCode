import type { useSync } from "../lib/useSync";
import { DB_FILE } from "../lib/github";

/** The copy on claude.ai runs inside a frame that isn't allowed to contact GitHub. */
export const canReachGitHub = window.self === window.top && !(window as { claude?: unknown }).claude;

interface Props {
  sync: ReturnType<typeof useSync>;
  onOpenSetup: () => void;
}

export function SyncBar({ sync, onOpenSetup }: Props) {
  const { connection, status, isPublic } = sync;
  const btn = "h-11 rounded-lg bg-raised px-5 font-semibold hover:bg-raised/70 disabled:opacity-50";

  if (!connection)
    return (
      <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-xl bg-panel p-3 pl-4">
        <p className="min-w-0 flex-1 basis-60 text-muted">
          <b className="block text-ink">Saved on this device only</b>
          Sync with GitHub to use the same counts on your phone and computer.
        </p>
        <button type="button" onClick={onOpenSetup}
          className="h-12 w-full rounded-lg bg-ink px-6 font-bold text-ground hover:bg-muted sm:w-auto">
          Sync with GitHub
        </button>
      </div>
    );

  const busy = status.state === "busy";
  const text =
    status.state === "busy" ? "Syncing with GitHub"
    : status.state === "done" ? `Saved to GitHub at ${status.at.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`
    : status.state === "error" ? status.message
    : "Connected to GitHub";
  const file = `https://github.com/${encodeURIComponent(connection.owner)}/${encodeURIComponent(connection.repo)}/commits/HEAD/${DB_FILE}`;
  return (
    <div className="mt-6 rounded-xl bg-panel p-3 pl-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="min-w-0 flex-1 basis-60">
          <p role="status" data-testid="sync-status" className={status.state === "error" ? "text-alert" : "font-semibold"}>{text}</p>
          <p className="flex flex-wrap gap-x-4 text-[15px] text-muted">
            <a href={file} target="_blank" rel="noreferrer" className="py-1 underline underline-offset-4 hover:text-ink">History on GitHub</a>
            <button type="button" onClick={onOpenSetup} className="py-1 underline underline-offset-4 hover:text-ink">Sync settings</button>
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" className={btn} disabled={busy} onClick={() => void sync.sync()} title="Send this device's changes to GitHub">Update</button>
          <button type="button" className={btn} disabled={busy} onClick={() => void sync.sync()} title="Get the latest from your other devices">Refresh</button>
        </div>
      </div>
      {isPublic && <p className="mt-2 text-alert">{connection.repo} is a public repository, so anyone can see your earnings. Make it private in its GitHub settings.</p>}
    </div>
  );
}
