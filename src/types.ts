export interface PrintEntry {
  id: string;
  printType: string;
  platesPrinted: number;
  gramsPerPlate: number;
  unitsPerPlate: number;
}

/** The form's raw text values, before validation. */
export interface EntryDraft {
  printType: string;
  gramsPerPlate: string;
  unitsPerPlate: string;
  platesPrinted: string;
}
