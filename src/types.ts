export interface PrintEntry {
  id: string;
  printType: string;
  platesPrinted: number;
  gramsPerPlate: number;
  /** null when the number of units per plate isn't known. */
  unitsPerPlate: number | null;
}

/** The form's raw text values, before validation. */
export interface EntryDraft {
  printType: string;
  gramsPerPlate: string;
  unitsPerPlate: string;
  platesPrinted: string;
}
