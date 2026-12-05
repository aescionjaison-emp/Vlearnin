import { getApiUrl } from "./api";

const DB_NAME = "vlearnin_media_db";
const STORE_NAME = "videos";
const DB_VERSION = 1;

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Failed to open IndexedDB"));
  });
}

export async function saveVideoToIdb(blob: Blob): Promise<string> {
  const id = `vid-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const db = await openMediaDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(blob, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error("Failed to store video"));
  });
  db.close();
  return `idb://video/${id}`;
}

export async function getVideoBlobFromIdb(id: string): Promise<Blob | null> {
  const db = await openMediaDb();
  const blob = await new Promise<Blob | null>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).get(id);
    req.onsuccess = () => resolve((req.result as Blob) || null);
    req.onerror = () => reject(req.error || new Error("Failed to read video"));
  });
  db.close();
  return blob;
}

export async function resolveMediaUrl(
  rawUrl?: string | null,
): Promise<{ url: string; revoke: boolean }> {
  if (!rawUrl) return { url: "", revoke: false };
  if (rawUrl.startsWith("idb://video/")) {
    const id = rawUrl.replace("idb://video/", "");
    try {
      const blob = await getVideoBlobFromIdb(id);
      if (blob) {
        return { url: URL.createObjectURL(blob), revoke: true };
      }
    } catch {
      return { url: "", revoke: false };
    }
    return { url: "", revoke: false };
  }
  if (rawUrl.startsWith("/api/")) {
    return { url: getApiUrl(rawUrl.replace(/^\/api/, "")), revoke: false };
  }
  return { url: rawUrl, revoke: false };
}
