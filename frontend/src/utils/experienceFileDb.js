const DB_NAME = 'kairos_constellation_files_db';
const DB_VERSION = 1;
const STORE_NAME = 'experience_files';

// In-memory fallback for environments without IndexedDB (e.g., Node/jsdom tests)
const memoryFiles = new Map();

function hasIndexedDb() {
  return typeof indexedDB !== 'undefined';
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'evidenceId' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open experience file database.'));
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
 * Store an uploaded experience File/Blob keyed by its evidence ID.
 */
export async function saveExperienceFile(evidenceId, file) {
  const key = Number(evidenceId);
  if (!Number.isFinite(key) || !file) return null;

  const record = {
    evidenceId: key,
    name: file.name || 'experience-file',
    type: file.type || '',
    size: Number(file.size) || 0,
    file,
    savedAt: new Date().toISOString(),
  };

  if (!hasIndexedDb()) {
    memoryFiles.set(key, record);
    return record;
  }

  await runTransaction('readwrite', (store) => store.put(record));
  return record;
}

/**
 * Retrieve a previously uploaded experience file record by evidence ID.
 */
export async function getExperienceFile(evidenceId) {
  const key = Number(evidenceId);
  if (!Number.isFinite(key)) return null;

  if (!hasIndexedDb()) {
    return memoryFiles.get(key) || null;
  }

  const record = await runTransaction('readonly', (store) => store.get(key));
  return record || null;
}

/**
 * Delete one or more uploaded experience files when evidence or a skill is removed.
 */
export async function deleteExperienceFiles(evidenceIds) {
  const keys = (Array.isArray(evidenceIds) ? evidenceIds : [evidenceIds])
    .map(Number)
    .filter(Number.isFinite);
  if (keys.length === 0) return;

  if (!hasIndexedDb()) {
    keys.forEach((k) => memoryFiles.delete(k));
    return;
  }

  await runTransaction('readwrite', (store) => {
    keys.forEach((k) => store.delete(k));
  });
}
