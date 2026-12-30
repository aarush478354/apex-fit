import type { StateStorage } from 'zustand/middleware';
import type { Photo } from '../types';

/** Preview build only: data lasts until the page is reloaded. */
const kv = new Map<string, string>();
const photos = new Map<string, Photo>();

export const stateStorage: StateStorage = {
  getItem: (k) => kv.get(k) ?? null,
  setItem: (k, v) => void kv.set(k, v),
  removeItem: (k) => void kv.delete(k),
};
export const vault = {
  all: async () => [...photos.values()],
  put: async (p: Photo) => void photos.set(p.id, p),
  remove: async (id: string) => void photos.delete(id),
};
export const PERSISTENT: boolean = false;
