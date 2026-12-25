import { useEffect, useState } from "react";
import { EntryCard } from "./components/EntryCard";
import { EntryForm } from "./components/EntryForm";
import { Summary } from "./components/Summary";
import { SyncBar } from "./components/SyncBar";
import { SyncDialog } from "./components/SyncDialog";
import { PAY_RATE } from "./lib/calc";
import type { OpenForm } from "./lib/hot";
import { ENTRIES_KEY, loadCompact, loadEntries, newId, parseEntries, saveCompact, saveEntries } from "./lib/storage";
import { useSync } from "./lib/useSync";
import type { PrintEntry } from "./types";

const BLANK = { printType: "", gramsPerPlate: "", unitsPerPlate: "", platesPrinted: "0" };

export function App({ initialForm }: { initialForm: OpenForm | null }) {
  const [entries, setEntries] = useState<PrintEntry[]>(loadEntries);
  const [compact, setCompact] = useState(loadCompact);
  const [form, setForm] = useState<OpenForm | null>(initialForm);
  const [removed, setRemoved] = useState<{ entry: PrintEntry; index: number } | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const [syncOpen, setSyncOpen] = useState(false);

  useEffect(() => setSaveFailed(!saveEntries(entries)), [entries]);
  useEffect(() => saveCompact(compact), [compact]);
  const sync = useSync(entries, setEntries); // after the save effect: it reads what was saved

  // Keep two open tabs in step, so neither overwrites the other's count.
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key === ENTRIES_KEY) setEntries(parseEntries(e.newValue).entries);
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  useEffect(() => {
    if (!removed) return;
    const timer = setTimeout(() => setRemoved(null), 10_000);
    return () => clearTimeout(timer);
  }, [removed]);

  const step = (id: string, by: 1 | -1) =>
    setEntries((list) => list.map((e) => (e.id === id ? { ...e, platesPrinted: Math.max(0, e.platesPrinted + by) } : e)));

  function save(values: Omit<PrintEntry, "id">, editId: string | null) {
    const id = editId ?? newId();
    setEntries((list) =>
      list.some((e) => e.id === id) ? list.map((e) => (e.id === id ? { id, ...values } : e)) : [...list, { id, ...values }],
    );
    setForm(null);
  }

  function remove(entry: PrintEntry) {
    setRemoved({ entry, index: entries.findIndex((e) => e.id === entry.id) });
    setEntries((list) => list.filter((e) => e.id !== entry.id));
  }

  function undoRemove() {
    if (!removed) return;
    setEntries((list) => [...list.slice(0, removed.index), removed.entry, ...list.slice(removed.index)]);
    setRemoved(null);
  }

  const edit = (e: PrintEntry) =>
    setForm({
      editId: e.id,
      draft: {
        printType: e.printType,
        gramsPerPlate: String(e.gramsPerPlate),
        unitsPerPlate: e.unitsPerPlate === null ? "" : String(e.unitsPerPlate),
        platesPrinted: String(e.platesPrinted),
      },
    });

  const viewButton = (label: string, value: boolean) => (
    <button type="button" aria-pressed={compact === value} onClick={() => setCompact(value)}
      className="h-10 rounded-md px-4 font-semibold text-muted hover:text-ink aria-pressed:bg-raised aria-pressed:text-ink">
      {label}
    </button>
  );

  return (
    <main className="mx-auto max-w-5xl px-4 pb-28 pt-8 sm:px-6 sm:pt-12">
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div>
          <h1 className="font-display text-5xl font-extrabold leading-[0.95] sm:text-6xl">3D Print Production Tracker</h1>
          <p className="mt-2 text-lg text-muted">Payment Rate: ${PAY_RATE} / gram</p>
        </div>
        <button type="button" onClick={() => setForm({ editId: null, draft: BLANK })}
          className="h-14 w-full rounded-xl bg-plate px-6 text-lg font-bold text-plate-ink hover:bg-plate-deep sm:w-auto">
          + Add New Print
        </button>
      </header>

      <SyncBar sync={sync} onOpenSetup={() => setSyncOpen(true)} />

      {saveFailed && (
        <p role="alert" className="mt-6 rounded-xl border-2 border-alert p-4 text-alert">
          This browser is blocking saved data, so your counts will be lost when you close the page. Turn off private browsing, or open the tracker in another browser.
        </p>
      )}

      <section aria-label="Prints" className="mt-9">
        {entries.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-raised px-6 py-12 text-center">
            <h2 className="font-display text-4xl font-extrabold">No prints yet</h2>
            <p className="mx-auto mt-1 max-w-md text-muted">Add a print type with its grams and units per plate, then press + each time you start a plate.</p>
            <button type="button" onClick={() => setForm({ editId: null, draft: { ...BLANK, printType: "Gengar", gramsPerPlate: "339", unitsPerPlate: "33" } })}
              className="mt-5 h-12 rounded-lg bg-raised px-5 font-semibold hover:bg-raised/70">
              Start with Gengar (339g, 33 units)
            </button>
          </div>
        ) : (
          <>
            <div role="group" aria-label="List view" className="mb-3 flex w-fit rounded-lg bg-panel p-1">
              {viewButton("Detailed", false)}
              {viewButton("Compact", true)}
            </div>
            <ul className={`grid ${compact ? "gap-2" : "gap-4"}`}>
              {entries.map((e) => (
                <EntryCard key={e.id} entry={e} compact={compact} onStep={step} onEdit={edit} onDelete={remove} />
              ))}
            </ul>
          </>
        )}
      </section>

      <Summary entries={entries} />

      {syncOpen && (
        <SyncDialog sync={sync} entries={entries} onImport={(list) => setEntries((now) => [...now, ...list])} onClose={() => setSyncOpen(false)} />
      )}
      {form && <EntryForm initial={form} onSave={save} onClose={() => setForm(null)} />}

      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-5 z-20 flex justify-center">
        {removed && (
          <div className="pointer-events-auto flex max-w-full items-center gap-4 rounded-xl bg-ink py-2 pl-5 pr-2 text-ground shadow-xl">
            <span className="min-w-0 truncate">Deleted {removed.entry.printType}</span>
            <button type="button" onClick={undoRemove} className="h-11 rounded-lg px-4 font-bold underline underline-offset-4 focus-visible:outline-ground">Undo</button>
          </div>
        )}
      </div>
    </main>
  );
}
