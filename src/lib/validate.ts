import type { EntryDraft, PrintEntry } from "../types";

export type DraftErrors = Partial<Record<keyof EntryDraft, string>>;

export function isPrintEntry(v: unknown): v is PrintEntry {
  if (typeof v !== "object" || v === null) return false;
  const e = v as Record<string, unknown>;
  return (
    typeof e.id === "string" && e.id !== "" &&
    typeof e.printType === "string" && e.printType.trim() !== "" &&
    Number.isInteger(e.platesPrinted) && (e.platesPrinted as number) >= 0 &&
    Number.isFinite(e.gramsPerPlate) && (e.gramsPerPlate as number) > 0 &&
    (e.unitsPerPlate === null || (Number.isInteger(e.unitsPerPlate) && (e.unitsPerPlate as number) > 0))
  );
}

const toNumber = (s: string) => (s.trim() === "" ? NaN : Number(s));

/** Returns field errors, or the clean values when everything is valid. */
export function parseDraft(d: EntryDraft): { errors: DraftErrors; values: Omit<PrintEntry, "id"> } {
  const values = {
    printType: d.printType.trim().replace(/\s+/g, " "),
    gramsPerPlate: toNumber(d.gramsPerPlate),
    unitsPerPlate: d.unitsPerPlate.trim() === "" ? null : Number(d.unitsPerPlate),
    platesPrinted: toNumber(d.platesPrinted),
  };
  const errors: DraftErrors = {};
  if (!values.printType) errors.printType = "Enter a name, such as Gengar.";
  if (!(Number.isFinite(values.gramsPerPlate) && values.gramsPerPlate > 0))
    errors.gramsPerPlate = "Enter a weight above 0.";
  if (values.unitsPerPlate !== null && !(Number.isSafeInteger(values.unitsPerPlate) && values.unitsPerPlate > 0))
    errors.unitsPerPlate = "Enter a whole number above 0, or leave it empty.";
  if (!(Number.isSafeInteger(values.platesPrinted) && values.platesPrinted >= 0))
    errors.platesPrinted = "Enter 0 or a whole number.";
  return { errors, values };
}
