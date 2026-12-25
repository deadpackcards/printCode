import { useEffect, useRef, useState } from "react";
import { rememberForm, type OpenForm } from "../lib/hot";
import { parseDraft, type DraftErrors } from "../lib/validate";
import type { EntryDraft, PrintEntry } from "../types";

interface Props {
  initial: OpenForm;
  onSave: (values: Omit<PrintEntry, "id">, editId: string | null) => void;
  onClose: () => void;
}

const FIELDS: { key: keyof EntryDraft; label: string; hint: string; mode: "text" | "decimal" | "numeric" }[] = [
  { key: "printType", label: "Print type", hint: "Gengar", mode: "text" },
  { key: "gramsPerPlate", label: "Grams per plate", hint: "339", mode: "decimal" },
  { key: "unitsPerPlate", label: "Units per plate", hint: "33 (optional)", mode: "numeric" },
  { key: "platesPrinted", label: "Plates printed", hint: "0", mode: "numeric" },
];

export function EntryForm({ initial, onSave, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(initial.draft);
  const [errors, setErrors] = useState<DraftErrors>({});

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    document.getElementById("field-printType")?.focus();
  }, []);

  useEffect(() => {
    rememberForm({ editId: initial.editId, draft });
    return () => rememberForm(null);
  }, [draft, initial.editId]);

  function change(key: keyof EntryDraft, value: string) {
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  }

  function submit(ev: React.FormEvent) {
    ev.preventDefault();
    const { errors: found, values } = parseDraft(draft);
    // A number box reports half-typed text as empty, so don't mistake that for "no unit count".
    const units = document.getElementById("field-unitsPerPlate") as HTMLInputElement;
    if (units.validity.badInput) found.unitsPerPlate = "Enter a whole number above 0, or leave it empty.";
    const firstBad = FIELDS.find((f) => found[f.key]);
    if (firstBad) {
      setErrors(found);
      document.getElementById(`field-${firstBad.key}`)?.focus();
      return;
    }
    onSave(values, initial.editId);
  }

  return (
    <dialog ref={dialog} aria-labelledby="form-title" onClose={onClose}
      className="m-auto w-[min(30rem,calc(100vw-2rem))] rounded-2xl bg-panel p-6 text-ink backdrop:bg-black/70">
      <form onSubmit={submit} noValidate>
        <h2 id="form-title" className="font-display text-4xl font-extrabold leading-none">
          {initial.editId ? "Edit print" : "Add new print"}
        </h2>
        <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4">
          {FIELDS.map(({ key, label, hint, mode }) => (
            <div key={key} className={mode === "text" || key === "platesPrinted" ? "col-span-2" : ""}>
              <label htmlFor={`field-${key}`} className="mb-1 block font-semibold">{label}</label>
              <input
                id={`field-${key}`}
                type={mode === "text" ? "text" : "number"}
                inputMode={mode}
                min={0}
                step={mode === "decimal" ? "any" : 1}
                maxLength={60}
                autoComplete="off"
                placeholder={hint}
                value={draft[key]}
                onChange={(e) => change(key, e.target.value)}
                onWheel={(e) => e.currentTarget.blur()}
                aria-invalid={!!errors[key]}
                aria-describedby={errors[key] ? `error-${key}` : undefined}
                className="h-12 w-full rounded-lg border-2 border-muted/50 bg-ground px-3 text-lg placeholder:text-muted/60 aria-invalid:border-alert"
              />
              {errors[key] && <p id={`error-${key}`} className="mt-1 text-[15px] text-alert">{errors[key]}</p>}
            </div>
          ))}
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="h-12 rounded-lg px-5 font-semibold text-muted hover:bg-raised hover:text-ink">Cancel</button>
          <button type="submit" className="h-12 rounded-lg bg-plate px-6 font-bold text-plate-ink hover:bg-plate-deep">Save Print</button>
        </div>
      </form>
    </dialog>
  );
}
