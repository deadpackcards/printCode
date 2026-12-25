const base = {
  viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
  strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true,
} as const;

export const Plus = () => <svg {...base} strokeWidth={3.2} className="size-7"><path d="M12 5v14M5 12h14" /></svg>;
export const Minus = () => <svg {...base} strokeWidth={3.2} className="size-7"><path d="M5 12h14" /></svg>;
export const Pencil = () => <svg {...base} strokeWidth={2} className="size-5"><path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 013 3L8 19l-4 1z" /></svg>;
export const Trash = () => <svg {...base} strokeWidth={2} className="size-5"><path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5M14 11v5" /></svg>;
export const Eye = () => <svg {...base} strokeWidth={2} className="size-6"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /></svg>;
export const EyeOff = () => <svg {...base} strokeWidth={2} className="size-6"><path d="M4 4l16 16M9.5 5.9A9 9 0 0112 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 01-3 3.7M6 7.7A16 16 0 002.5 12S6 18.5 12 18.5a9 9 0 004-.9M10 10a3 3 0 004 4" /></svg>;
