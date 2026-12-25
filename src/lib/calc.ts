import type { PrintEntry } from "../types";

/** Dollars paid per gram of printed material. */
export const PAY_RATE = 0.096;

export interface Totals {
  plates: number;
  /** Leaves out prints with no unit count. */
  units: number;
  /** Printed plates that `units` leaves out. */
  uncountedPlates: number;
  grams: number;
  earnings: number;
}

export interface TypeTotals extends Totals {
  printType: string;
}

/** Price per unit, always rounded up to the next penny. Null when the unit count isn't known. */
export function pricePerUnit(gramsPerPlate: number, unitsPerPlate: number | null): number | null {
  if (unitsPerPlate === null) return null;
  const cents = ((gramsPerPlate * PAY_RATE) / unitsPerPlate) * 100;
  // Strip floating-point noise first: an exact $0.07 can compute as
  // 7.000000000000001 cents, which would wrongly round up to $0.08.
  return Math.ceil(Number(cents.toFixed(8))) / 100;
}

/** Totals use the real gram rate, never the rounded unit price. */
export function entryTotals(e: PrintEntry): Totals {
  const grams = e.platesPrinted * e.gramsPerPlate;
  return {
    plates: e.platesPrinted,
    units: e.platesPrinted * (e.unitsPerPlate ?? 0),
    uncountedPlates: e.unitsPerPlate === null ? e.platesPrinted : 0,
    grams,
    earnings: grams * PAY_RATE,
  };
}

function add(a: Totals, b: Totals): Totals {
  return {
    plates: a.plates + b.plates,
    units: a.units + b.units,
    uncountedPlates: a.uncountedPlates + b.uncountedPlates,
    grams: a.grams + b.grams,
    earnings: a.earnings + b.earnings,
  };
}

const ZERO: Totals = { plates: 0, units: 0, uncountedPlates: 0, grams: 0, earnings: 0 };

export function overallTotals(entries: PrintEntry[]): Totals {
  return entries.map(entryTotals).reduce(add, ZERO);
}

/** One row per print type. "Gengar" and "gengar " count as the same type. */
export function totalsByType(entries: PrintEntry[]): TypeTotals[] {
  const groups = new Map<string, TypeTotals>();
  for (const e of entries) {
    const key = e.printType.trim().toLowerCase();
    const group = groups.get(key) ?? { printType: e.printType, ...ZERO };
    groups.set(key, { printType: group.printType, ...add(group, entryTotals(e)) });
  }
  return [...groups.values()];
}

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const num = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

export const formatUSD = (v: number) => usd.format(Number(v.toFixed(8)));
export const formatNumber = (v: number) => num.format(v);
