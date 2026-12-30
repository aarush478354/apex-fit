import type { StateStorage } from 'zustand/middleware';
import type { Photo } from '../types';

/** App state lives in localStorage. */
export const stateStorage: StateStorage = {
  getItem: (k) => localStorage.getItem(k),
  setItem: (k, v) => localStorage.setItem(k, v),
  removeItem: (k) => localStorage.removeItem(k),
};

/** Photos are large, so they live in IndexedDB. Nothing is uploaded. */
const open = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('apexfit-vault', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('photos', { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>) {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction('photos', mode);
    const req = fn(tx.objectStore('photos'));
    tx.oncomplete = () => { db.close(); resolve(req.result); };
    tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
  });
}

export const vault = {
  all: () => run<Photo[]>('readonly', (s) => s.getAll()),
  put: async (p: Photo): Promise<void> => { await run('readwrite', (s) => s.put(p)); },
  remove: async (id: string): Promise<void> => { await run('readwrite', (s) => s.delete(id)); },
};
export const PERSISTENT: boolean = true;
