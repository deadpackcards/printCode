import type { EntryDraft } from "../types";

/** Keeps a half-filled form when the hosted page reloads for a new version. */
export interface OpenForm {
  editId: string | null;
  draft: EntryDraft;
}
interface HotState { form?: OpenForm | null }
interface Hot {
  data?: HotState;
  ready?: (start: (d?: HotState) => void) => void;
  snapshot?: (get: () => HotState) => void;
}

const hot = (window as { claude?: { hot?: Hot } }).claude?.hot;
let form: OpenForm | null = null;

export const rememberForm = (f: OpenForm | null) => { form = f; };

export function boot(start: (form: OpenForm | null) => void) {
  hot?.snapshot?.(() => ({ form }));
  const run = (d?: HotState) => start(d?.form ?? null);
  if (hot?.ready) hot.ready(run);
  else run(hot?.data);
}
