import { expect, test } from "vitest";
import type { PrintEntry } from "../types";
import { mergeEntries } from "./merge";
const e = (id: string, platesPrinted: number, printType = id): PrintEntry => ({ id, printType, platesPrinted, gramsPerPlate: 10, unitsPerPlate: 2 });

test("plate counts from both devices add up", () => {
  expect(mergeEntries([e("a", 3)], [e("a", 5)], [e("a", 4)])).toEqual([e("a", 6)]);
});
test("adds, renames and deletes from both sides are kept", () => {
  const base = [e("a", 1), e("b", 1), e("c", 1)];
  const local = [e("a", 1, "Renamed"), e("c", 1), e("new-here", 1)];
  const remote = [e("a", 2), e("b", 1), e("new-there", 1)];
  expect(mergeEntries(base, local, remote)).toEqual([e("a", 2, "Renamed"), e("new-there", 1), e("new-here", 1)]);
});
