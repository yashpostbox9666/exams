const DB_NAME = 'exam_command_center_files_v1';
const STORE_NAME = 'attachments';

interface StoredFileRecord {
  id: string;
  name: string;
  mimeType: string;
  blob: Blob;
  savedAt: string;
}

const memoryFallback = new Map<string, StoredFileRecord>();

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveLocalAttachment(
  bytes: Uint8Array,
  name: string,
  mimeType: string
): Promise<string> {
  const id = `loc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: mimeType || 'application/octet-stream' });
  const record: StoredFileRecord = {
    id,
    name,
    mimeType: mimeType || 'application/octet-stream',
    blob,
    savedAt: new Date().toISOString()
  };

  if (!hasIndexedDb()) {
    memoryFallback.set(id, record);
    return id;
  }

  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    memoryFallback.set(id, record);
  }
  return id;
}

export async function getLocalAttachment(id: string): Promise<StoredFileRecord | null> {
  if (!id) return null;
  if (!hasIndexedDb()) {
    return memoryFallback.get(id) ?? null;
  }

  try {
    const db = await openDb();
    const record = await new Promise<StoredFileRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve((req.result as StoredFileRecord | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return record ?? memoryFallback.get(id) ?? null;
  } catch {
    return memoryFallback.get(id) ?? null;
  }
}

export async function openLocalAttachmentInNewTab(id: string): Promise<boolean> {
  const record = await getLocalAttachment(id);
  if (!record) return false;
  const url = URL.createObjectURL(record.blob);
  const win = window.open(url, '_blank', 'noopener,noreferrer');
  if (!win) {
    const a = document.createElement('a');
    a.href = url;
    a.download = record.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}

export async function deleteLocalAttachment(id: string): Promise<void> {
  memoryFallback.delete(id);
  if (!id || !hasIndexedDb()) return;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore storage cleanup error
  }
}
