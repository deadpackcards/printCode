import type { PrintEntry } from "../types";
import { Minus, Plus } from "./Icons";

interface Props {
  entry: PrintEntry;
  compact?: boolean;
  onStep: (id: string, by: 1 | -1) => void;
}

export function PlateCounter({ entry, compact, onStep }: Props) {
  const { id, printType, platesPrinted } = entry;
  const btn = `grid shrink-0 place-items-center rounded-lg bg-plate-ink text-plate transition-colors hover:bg-ground active:bg-black disabled:opacity-35 ${compact ? "size-12" : "size-16"}`;
  return (
    <div className={`relative ${compact ? "" : "pb-2"}`}>
      <div
        role="group"
        aria-label={`${printType} plates printed`}
        className={`build-plate relative z-10 flex items-center justify-between gap-2 rounded-xl text-plate-ink ${compact ? "p-1.5" : "p-3"}`}
      >
        <button type="button" className={btn} disabled={platesPrinted === 0}
          aria-label={`Remove one ${printType} plate`} onClick={() => onStep(id, -1)}>
          <Minus />
        </button>
        <output aria-live="polite" data-testid="count"
          className={`min-w-0 flex-1 text-center font-display font-extrabold leading-none ${
            compact ? "min-w-14 text-4xl" : platesPrinted > 9999 ? "text-5xl" : "text-7xl"
          }`}>
          {platesPrinted}
        </output>
        <button type="button" className={btn}
          aria-label={`Add one ${printType} plate`} onClick={() => onStep(id, 1)}>
          <Plus />
        </button>
      </div>
      {!compact && <div aria-hidden className="absolute inset-x-[36%] bottom-0 h-5 rounded-b-lg bg-plate-deep" />}
    </div>
  );
}
