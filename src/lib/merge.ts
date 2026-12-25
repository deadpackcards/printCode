import type { PrintEntry } from "../types";

const same = (a: PrintEntry, b: PrintEntry) =>
  a.printType === b.printType && a.gramsPerPlate === b.gramsPerPlate &&
  a.unitsPerPlate === b.unitsPerPlate && a.platesPrinted === b.platesPrinted;

export const sameEntries = (a: PrintEntry[], b: PrintEntry[]) =>
  a.length === b.length && a.every((e, i) => e.id === b[i].id && same(e, b[i]));

/**
 * Combines two sets of changes made since `base`.
 * Plate counts add up: if the phone added 2 and the computer added 1, the result has all 3.
 * For other fields, a local edit wins. A delete on either side wins.
 */
export function mergeEntries(base: PrintEntry[], local: PrintEntry[], remote: PrintEntry[]): PrintEntry[] {
  const inBase = new Map(base.map((e) => [e.id, e]));
  const inLocal = new Map(local.map((e) => [e.id, e]));
  const inRemote = new Set(remote.map((e) => e.id));
  const out: PrintEntry[] = [];
  for (const r of remote) {
    const l = inLocal.get(r.id);
    const b = inBase.get(r.id);
    if (!l) {
      if (!b) out.push(r); // added on the other device
      continue; // otherwise deleted here
    }
    if (!b) {
      out.push(r);
      continue;
    }
    const pick = <K extends keyof PrintEntry>(k: K) => (l[k] !== b[k] ? l[k] : r[k]);
    out.push({
      id: r.id,
      printType: pick("printType"),
      platesPrinted: Math.max(0, r.platesPrinted + l.platesPrinted - b.platesPrinted),
      gramsPerPlate: pick("gramsPerPlate"),
      unitsPerPlate: pick("unitsPerPlate"),
    });
  }
  for (const l of local) if (!inRemote.has(l.id) && !inBase.has(l.id)) out.push(l); // added here
  return out;
}
