import { entryTotals, formatNumber, formatUSD, pricePerUnit } from "../lib/calc";
import type { PrintEntry } from "../types";
import { Pencil, Trash } from "./Icons";
import { PlateCounter } from "./PlateCounter";

interface Props {
  entry: PrintEntry;
  compact: boolean;
  onStep: (id: string, by: 1 | -1) => void;
  onEdit: (entry: PrintEntry) => void;
  onDelete: (entry: PrintEntry) => void;
}

function Actions({ entry, onEdit, onDelete }: Pick<Props, "entry" | "onEdit" | "onDelete">) {
  const btn = "grid size-11 place-items-center rounded-lg text-muted hover:bg-raised hover:text-ink";
  return (
    <div className="ml-auto flex shrink-0">
      <button type="button" className={btn} aria-label={`Edit ${entry.printType}`} title="Edit" onClick={() => onEdit(entry)}><Pencil /></button>
      <button type="button" className={btn} aria-label={`Delete ${entry.printType}`} title="Delete" onClick={() => onDelete(entry)}><Trash /></button>
    </div>
  );
}

export function EntryCard({ entry, compact, onStep, onEdit, onDelete }: Props) {
  const t = entryTotals(entry);
  const unitPrice = pricePerUnit(entry.gramsPerPlate, entry.unitsPerPlate);
  const price = unitPrice === null ? null : formatUSD(unitPrice);

  if (compact) {
    return (
      <li className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-panel p-2 sm:flex-nowrap">
        <PlateCounter entry={entry} compact onStep={onStep} />
        <p data-testid="compact-line" className="order-1 min-w-0 grow basis-1/2 pl-1 font-medium wrap-anywhere sm:order-none sm:basis-0 sm:p-0">
          {entry.platesPrinted}x {entry.printType} | {formatNumber(entry.gramsPerPlate)}g{entry.unitsPerPlate !== null && ` | ${formatNumber(entry.unitsPerPlate)}u | ${price}/unit`}
        </p>
        <span className="order-2 pr-2 text-xl font-bold sm:order-none sm:p-0">{formatUSD(t.earnings)}</span>
        <Actions entry={entry} onEdit={onEdit} onDelete={onDelete} />
      </li>
    );
  }

  const totals: [string, string][] = [
    ["Total units", entry.unitsPerPlate === null ? "Not set" : formatNumber(t.units)],
    ["Total grams", formatNumber(t.grams)],
    ["Earnings", formatUSD(t.earnings)],
  ];
  return (
    <li className="grid gap-x-7 gap-y-4 rounded-2xl bg-panel p-4 md:grid-cols-[17rem_minmax(0,1fr)] md:p-5">
      <div className="self-center"><PlateCounter entry={entry} onStep={onStep} /></div>
      <div className="flex min-w-0 flex-col justify-between gap-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-display text-4xl font-extrabold leading-none wrap-anywhere">{entry.printType}</h3>
            <ul className="mt-2 flex flex-wrap gap-x-5 text-muted">
              <li>{formatNumber(entry.gramsPerPlate)}g / plate</li>
              {entry.unitsPerPlate === null ? (
                <li>No unit count</li>
              ) : (
                <>
                  <li>{formatNumber(entry.unitsPerPlate)} {entry.unitsPerPlate === 1 ? "unit" : "units"} / plate</li>
                  <li className="font-semibold text-ink">{price} / unit</li>
                </>
              )}
            </ul>
          </div>
          <Actions entry={entry} onEdit={onEdit} onDelete={onDelete} />
        </div>
        <dl className="grid grid-cols-3 gap-3 border-t border-raised pt-3">
          {totals.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-[15px] text-muted">{label}</dt>
              <dd className={`text-xl font-bold wrap-anywhere sm:text-2xl ${label === "Earnings" ? "text-plate" : ""}`}>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </li>
  );
}
