const DB_NAME = 'kairos_portfolio_db';
const DB_VERSION = 1;
const STORE_NAME = 'portfolios';

// In-memory fallback for environments without IndexedDB (e.g. Node unit tests)
const memoryStore = new Map();

function hasIndexedDb() {
  return typeof indexedDB !== 'undefined';
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'studentId' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open portfolio database.'));
  });
}

function runTransaction(mode, executor) {
  return openDatabase().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, mode);
        const store = tx.objectStore(STORE_NAME);
        let request;
        try {
          request = executor(store);
        } catch (err) {
          db.close();
          reject(err);
          return;
        }
        tx.oncomplete = () => {
          db.close();
          resolve(request ? request.result : undefined);
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error || new Error('IndexedDB transaction failed.'));
        };
      })
  );
}

/**
 * Retrieve a student's stored portfolio record (including resumeFile and profileImage Blobs).
 */
export async function getPortfolioRecord(studentId) {
  const key = Number(studentId);
  if (!Number.isFinite(key)) return null;
  if (!hasIndexedDb()) {
    return memoryStore.get(key) || null;
  }
  const record = await runTransaction('readonly', (store) => store.get(key));
  return record || null;
}

/**
 * Merge and persist a student's portfolio fields and media Blobs into IndexedDB.
 */
export async function savePortfolioRecord(studentId, partialRecord) {
  const key = Number(studentId);
  if (!Number.isFinite(key)) throw new Error('Invalid student ID.');

  const existing = (await getPortfolioRecord(key)) || {};
  const nextRecord = {
    ...existing,
    ...partialRecord,
    studentId: key,
    updatedAt: new Date().toISOString(),
  };

  if (!hasIndexedDb()) {
    memoryStore.set(key, nextRecord);
    return nextRecord;
  }

  await runTransaction('readwrite', (store) => store.put(nextRecord));
  return nextRecord;
}

/**
 * Clear all stored portfolio records (used when resetting demo data).
 */
export async function clearPortfolioStorage() {
  memoryStore.clear();
  if (!hasIndexedDb()) return;
  await runTransaction('readwrite', (store) => store.clear());
}

/**
 * Compress and resize an uploaded image file to a lightweight JPEG Blob.
 */
export async function compressProfileImage(file, maxSize = 400) {
  if (!file) return null;
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return file;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Could not read the selected image file.'));
      image.src = objectUrl;
    });

    const scale = Math.min(1, maxSize / Math.max(img.width || 1, img.height || 1));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, width, height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    return blob || file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
