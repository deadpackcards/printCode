import { expect, test } from "vitest";
import type { PrintEntry } from "../types";
import { entryTotals, formatUSD, overallTotals, pricePerUnit, totalsByType } from "./calc";
import { parseEntries } from "./storage";
import { parseDraft } from "./validate";

const e = (printType: string, platesPrinted: number, gramsPerPlate: number, unitsPerPlate: number | null): PrintEntry =>
  ({ id: printType + platesPrinted, printType, platesPrinted, gramsPerPlate, unitsPerPlate });

test("Gengar example from the spec", () => {
  expect(pricePerUnit(339, 33)).toBe(0.99);
  const t = entryTotals(e("Gengar", 3, 339, 33));
  expect([t.units, t.grams, formatUSD(t.earnings)]).toEqual([99, 1017, "$97.63"]);
});

test("unit price matches exact integer arithmetic for every whole-number plate", () => {
  for (let g = 1; g <= 1500; g++)
    for (let u = 1; u <= 120; u++)
      if (Math.round(pricePerUnit(g, u)! * 100) !== Math.floor((g * 96 + u * 10 - 1) / (u * 10)))
        throw new Error(`${g}g / ${u}u gave ${pricePerUnit(g, u)}`);
});

test("groups by type and totals the spec's table", () => {
  const list = [e("Gengar", 1, 339, 33), e("Pikachu", 2, 300, 40), e(" gengar", 2, 339, 33), e("Eevee", 4, 200, 30)];
  expect(totalsByType(list).map((r) => [r.printType, r.plates, r.units, r.grams, formatUSD(r.earnings)])).toEqual([
    ["Gengar", 3, 99, 1017, "$97.63"], ["Pikachu", 2, 80, 600, "$57.60"], ["Eevee", 4, 120, 800, "$76.80"],
  ]);
  expect(formatUSD(overallTotals(list).earnings)).toBe("$232.03");
});

test("prints without a unit count earn money but add no units", () => {
  const list = [e("gengar", 9, 287, null), e("ditto", 8, 280, 33)];
  expect(pricePerUnit(287, null)).toBeNull();
  const t = overallTotals(list);
  expect([t.plates, t.units, t.uncountedPlates, t.grams, formatUSD(t.earnings)]).toEqual([17, 264, 9, 4823, "$463.01"]);
  const ok = parseDraft({ printType: "gengar", gramsPerPlate: "287", unitsPerPlate: "", platesPrinted: "9" });
  expect(ok.errors).toEqual({});
  expect(ok.values.unitsPerPlate).toBeNull();
  expect(parseEntries(JSON.stringify(list))).toEqual({ entries: list, clean: true });
});

test("rejects bad input and bad stored data", () => {
  const bad = parseDraft({ printType: "  ", gramsPerPlate: "0", unitsPerPlate: "2.5", platesPrinted: "-1" });
  expect(Object.keys(bad.errors)).toHaveLength(4);
  expect(parseEntries("{oops").clean).toBe(false);
  expect(parseEntries(JSON.stringify([e("Mew", 1, 5, 5), e("Bad", -1, 5, 5)])).entries).toHaveLength(1);
});
