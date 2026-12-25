/**
 * Keeps the GitHub token on this device, encrypted with a key the browser will not export.
 * The token is never written to localStorage, never logged and never passed to the interface.
 * This protects the stored copy. It is not a server-side secret store: code running on this page can still use the token.
 */
const DB = "print-tracker-vault";
const STORE = "secrets";
const SLOT = "github-token";

interface Sealed { key: CryptoKey; iv: Uint8Array<ArrayBuffer>; data: ArrayBuffer }

/** Used when the browser has no secure storage. Forgotten when the page closes. */
let memoryOnly: string | null = null;

function transact<T>(mode: IDBTransactionMode, act: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(DB, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction(STORE, mode);
      const req = act(tx.objectStore(STORE));
      tx.oncomplete = () => { db.close(); resolve(req.result); };
      tx.onabort = tx.onerror = () => { db.close(); reject(tx.error); };
    };
  });
}

/** Returns false if the token could only be kept until the page closes. */
export async function saveToken(token: string): Promise<boolean> {
  try {
    const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(token));
    await transact("readwrite", (s) => s.put({ key, iv, data } satisfies Sealed, SLOT));
    memoryOnly = null;
    return true;
  } catch {
    memoryOnly = token;
    return false;
  }
}

export async function loadToken(): Promise<string | null> {
  if (memoryOnly) return memoryOnly;
  try {
    const sealed = (await transact("readonly", (s) => s.get(SLOT))) as Sealed | undefined;
    if (!sealed) return null;
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: sealed.iv }, sealed.key, sealed.data));
  } catch {
    return null;
  }
}

export async function removeToken(): Promise<void> {
  memoryOnly = null;
  await transact("readwrite", (s) => s.delete(SLOT));
}
