# 3D Print Production Tracker

React + TypeScript + Tailwind CSS. Data is saved in the browser's localStorage.

- `npm install`, then `npm run dev` to work on it
- `npm test` runs the calculation checks
- `npm run build` writes the whole app to one file, `docs/index.html`, which GitHub Pages serves

The pay rate is `PAY_RATE` in `src/lib/calc.ts`.

## Sync

The app reads and writes `database.json` in a separate private repository (`printData`) through GitHub's API,
using a fine-grained token with Contents: Read and write on that repository only. The token is typed into the app and is never stored in this repository. The browser keeps it encrypted in IndexedDB (`src/lib/tokenVault.ts`), not in localStorage.
Every change is pushed as a commit about 1.5 seconds after the last tap. Counts made on two devices at once are added together.
