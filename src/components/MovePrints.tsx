import { useState } from "react";
import { parseEntries } from "../lib/storage";
import type { PrintEntry } from "../types";
import { input, quiet } from "./styles";

interface Props {
  entries: PrintEntry[];
  onImport: (entries: PrintEntry[]) => void;
}

export function MovePrints({ entries, onImport }: Props) {
  const [pasted, setPasted] = useState("");
  const [note, setNote] = useState("");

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
    <div className="mt-6 border-t border-raised pt-5">
      <h3 className="text-xl font-bold">Move prints between copies</h3>
      <p className="mt-1 text-muted">Copy your prints in one copy of the tracker, then paste them into the other.</p>
      <button type="button" className={`mt-3 ${quiet}`} disabled={entries.length === 0} onClick={() => void copy()}>Copy my prints</button>
      <label htmlFor="sync-paste" className="mb-1 mt-4 block font-semibold">Paste prints</label>
      <textarea id="sync-paste" rows={2} className={`${input} h-auto py-2`} value={pasted} onChange={(e) => setPasted(e.target.value)} />
      <button type="button" className={`mt-2 ${quiet}`} disabled={!pasted.trim()} onClick={bringIn}>Add these prints</button>
      {note && <p role="status" className="mt-3">{note}</p>}
    </div>
  );
}
