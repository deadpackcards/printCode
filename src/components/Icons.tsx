const base = {
  viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
  strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true,
} as const;

export const Plus = () => <svg {...base} strokeWidth={3.2} className="size-7"><path d="M12 5v14M5 12h14" /></svg>;
export const Minus = () => <svg {...base} strokeWidth={3.2} className="size-7"><path d="M5 12h14" /></svg>;
export const Pencil = () => <svg {...base} strokeWidth={2} className="size-5"><path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 013 3L8 19l-4 1z" /></svg>;
export const Trash = () => <svg {...base} strokeWidth={2} className="size-5"><path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5M14 11v5" /></svg>;
