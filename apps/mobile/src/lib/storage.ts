import { createMMKV } from 'react-native-mmkv';

/** Local on-device store (profile copy, affinities, offline event queue). */
export const storage = createMMKV({ id: 'copiloto' });

export function getJSON<T>(key: string, fallback: T): T {
  const raw = storage.getString(key);
  if (raw === undefined) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function setJSON(key: string, value: unknown): void {
  storage.set(key, JSON.stringify(value));
}

export function removeKey(key: string): void {
  storage.remove(key);
}
