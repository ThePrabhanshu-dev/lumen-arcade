'use client';

import { useCallback, useState } from 'react';

export interface StorageApi {
  get<T>(key: string, fallback: T): T;
  set<T>(key: string, value: T): boolean;
  remove(key: string): void;
}

interface StoredEnvelope {
  v: number;
  value: unknown;
}

function safeLocalStorage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Namespaced, versioned localStorage access. Every access is guarded because storage can
 * throw in private modes, and quota errors must never break gameplay.
 */
export function createStorage(
  namespace: string,
  version = 1,
  backend: Storage | null = safeLocalStorage(),
): StorageApi {
  const prefix = `lumen:${namespace}:`;

  return {
    get<T>(key: string, fallback: T): T {
      if (!backend) return fallback;
      try {
        const raw = backend.getItem(prefix + key);
        if (raw === null) return fallback;
        const parsed = JSON.parse(raw) as Partial<StoredEnvelope>;
        if (parsed.v !== version || !('value' in parsed)) {
          backend.removeItem(prefix + key);
          return fallback;
        }
        return parsed.value as T;
      } catch {
        try {
          backend.removeItem(prefix + key);
        } catch {
          // Storage is unavailable. Ignore.
        }
        return fallback;
      }
    },
    set<T>(key: string, value: T): boolean {
      if (!backend) return false;
      try {
        const envelope: StoredEnvelope = { v: version, value };
        backend.setItem(prefix + key, JSON.stringify(envelope));
        return true;
      } catch {
        return false;
      }
    },
    remove(key: string): void {
      if (!backend) return;
      try {
        backend.removeItem(prefix + key);
      } catch {
        // Storage is unavailable. Ignore.
      }
    },
  };
}

const DATABASE_VERSION = 1;

function openDatabase(name: string, storeName: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable.'));
      return;
    }
    const request = indexedDB.open(name, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(storeName)) database.createObjectStore(storeName);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open IndexedDB.'));
  });
}

/** Read one versioned record from IndexedDB. Returns undefined when unavailable. */
export async function idbGet<T>(
  name: string,
  storeName: string,
  key: IDBValidKey,
): Promise<T | undefined> {
  try {
    const database = await openDatabase(name, storeName);
    try {
      return await new Promise<T | undefined>((resolve, reject) => {
        const request = database.transaction(storeName, 'readonly').objectStore(storeName).get(key);
        request.onsuccess = () => {
          const raw = request.result as StoredEnvelope | undefined;
          resolve(raw && raw.v === DATABASE_VERSION ? (raw.value as T) : undefined);
        };
        request.onerror = () => reject(request.error ?? new Error('IndexedDB read failed.'));
      });
    } finally {
      database.close();
    }
  } catch {
    return undefined;
  }
}

/** Write one versioned record to IndexedDB. Returns false on quota or availability errors. */
export async function idbSet<T>(
  name: string,
  storeName: string,
  key: IDBValidKey,
  value: T,
): Promise<boolean> {
  try {
    const database = await openDatabase(name, storeName);
    try {
      return await new Promise<boolean>((resolve) => {
        const transaction = database.transaction(storeName, 'readwrite');
        transaction
          .objectStore(storeName)
          .put({ v: DATABASE_VERSION, value } satisfies StoredEnvelope, key);
        transaction.oncomplete = () => resolve(true);
        transaction.onerror = () => resolve(false);
        transaction.onabort = () => resolve(false);
      });
    } finally {
      database.close();
    }
  } catch {
    return false;
  }
}

/** React state backed by namespaced localStorage. */
export function useStorage<T>(
  key: string,
  fallback: T,
  options: { namespace?: string; version?: number } = {},
): readonly [T, (value: T) => boolean, () => void] {
  const namespace = options.namespace ?? 'app';
  const version = options.version ?? 1;
  const [api] = useState(() => createStorage(namespace, version));
  const [value, setValue] = useState<T>(() => api.get(key, fallback));

  const save = useCallback(
    (next: T) => {
      setValue(next);
      return api.set(key, next);
    },
    [api, key],
  );

  const remove = useCallback(() => {
    api.remove(key);
    setValue(fallback);
  }, [api, fallback, key]);

  return [value, save, remove] as const;
}
