import { createMMKV, type MMKV } from 'react-native-mmkv';
import type { StateStorage } from 'zustand/middleware';

export const STORAGE_KEYS = {
  THEME: 'app.theme',
  AUTH: 'app.auth',
  LANGUAGE: 'app.language',
} as const;

let storageInstance: MMKV | null = null;

export const getMMKV = (): MMKV => {
  if (!storageInstance) {
    storageInstance = createMMKV({ id: 'app-storage' });
  }
  return storageInstance;
};

/**
 * Synchronous Nitro JSI Key-Value Storage helpers.
 * Nhanh gấp ~30x AsyncStorage, đọc/ghi tức thì không gây flash UI khi mở app.
 */
export const storage = {
  getString: (key: string): string | undefined => getMMKV().getString(key),
  setString: (key: string, value: string): void => {
    getMMKV().set(key, value);
  },
  getBoolean: (key: string): boolean | undefined => getMMKV().getBoolean(key),
  setBoolean: (key: string, value: boolean): void => {
    getMMKV().set(key, value);
  },
  getNumber: (key: string): number | undefined => getMMKV().getNumber(key),
  setNumber: (key: string, value: number): void => {
    getMMKV().set(key, value);
  },
  getObject: <T>(key: string): T | null => {
    const raw = getMMKV().getString(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  },
  setObject: <T>(key: string, value: T): void => {
    getMMKV().set(key, JSON.stringify(value));
  },
  remove: (key: string): void => {
    getMMKV().remove(key);
  },
  clearAll: (): void => {
    getMMKV().clearAll();
  },
};

/**
 * Zustand persist StateStorage adapter sử dụng MMKV v4 Nitro (đồng bộ 0ms).
 */
export const mmkvStorage: StateStorage = {
  getItem: name => getMMKV().getString(name) ?? null,
  setItem: (name, value) => {
    getMMKV().set(name, value);
  },
  removeItem: name => {
    getMMKV().remove(name);
  },
};
