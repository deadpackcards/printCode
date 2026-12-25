import { formatNumber, formatUSD, overallTotals, totalsByType } from "../lib/calc";
import type { PrintEntry } from "../types";

export function Summary({ entries }: { entries: PrintEntry[] }) {
  const all = overallTotals(entries);
  const rows = totalsByType(entries);
  const cell = "px-1.5 py-3 text-right sm:px-4";
  return (
    <section aria-labelledby="summary-title" className="mt-14">
      <h2 id="summary-title" className="font-display text-5xl font-extrabold leading-none">Production Summary</h2>
      <dl className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-[1fr_1fr_1.7fr] md:gap-4">
        <div className="flex flex-col justify-between rounded-2xl bg-raised p-4 sm:p-5">
          <dt className="font-semibold text-muted">Total plates printed</dt>
          <dd data-testid="total-plates" className="mt-3 font-display text-6xl font-extrabold leading-none wrap-anywhere">{formatNumber(all.plates)}</dd>
        </div>
        <div className="flex flex-col justify-between rounded-2xl bg-raised p-4 sm:p-5">
          <dt className="font-semibold text-muted">Total units produced</dt>
          <dd data-testid="total-units" className="mt-3 font-display text-6xl font-extrabold leading-none wrap-anywhere">{formatNumber(all.units)}</dd>
        </div>
        <div className="build-plate col-span-2 rounded-2xl p-4 text-plate-ink sm:p-5 md:col-span-1">
          <dt className="text-lg font-bold">Total earnings</dt>
          <dd data-testid="total-earnings" className="mt-2 font-display text-7xl font-extrabold leading-none wrap-anywhere lg:text-8xl">{formatUSD(all.earnings)}</dd>
        </div>
      </dl>

      {all.uncountedPlates > 0 && (
        <p className="mt-3 text-muted">
          Units leave out {formatNumber(all.uncountedPlates)} {all.uncountedPlates === 1 ? "plate" : "plates"} with no unit count. Earnings include every plate.
        </p>
      )}

      <h3 className="mt-9 text-xl font-bold">Totals by print type</h3>
      {rows.length === 0 ? (
        <p className="mt-2 text-muted">Each print type gets a row here once you add it.</p>
      ) : (
        <div className="mt-3 overflow-x-auto rounded-2xl bg-panel">
          <table className="w-full text-[14px] sm:text-[17px]">
            <thead>
              <tr className="border-b-2 border-raised text-muted">
                <th scope="col" className="py-3 pl-3 pr-1 text-left font-semibold sm:pl-4 sm:pr-2">Print type</th>
                {["Plates", "Units", "Grams", "Earnings"].map((h) => <th key={h} scope="col" className={`${cell} font-semibold last:pr-3 sm:last:pr-4`}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.printType.toLowerCase()} className="border-b border-raised last:border-0">
                  <th scope="row" className="max-w-60 py-3 pl-3 pr-1 text-left font-bold break-words sm:pl-4 sm:pr-2">{r.printType}</th>
                  <td className={cell}>{formatNumber(r.plates)}</td>
                  <td className={cell}>{r.units === 0 && r.uncountedPlates > 0 ? "Not set" : formatNumber(r.units)}</td>
                  <td className={cell}>{formatNumber(r.grams)}</td>
                  <td className={`${cell} pr-3 font-bold text-plate sm:pr-4`}>{formatUSD(r.earnings)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
