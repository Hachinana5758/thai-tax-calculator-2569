import { useCallback, useEffect, useState } from 'react';

interface VersionedEnvelope<T> {
  version: number;
  updatedAt: string;
  data: T;
}

/**
 * Safe versioned localStorage hook with JSON error handling and fallback recovery.
 */
export function useLocalStorage<T>(
  key: string,
  initialValue: T,
  version = 1,
): [T, (value: T | ((prev: T) => T)) => void, () => void] {
  const readValue = useCallback((): T => {
    if (typeof window === 'undefined') {
      return initialValue;
    }
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) {
        return initialValue;
      }
      const parsed = JSON.parse(raw) as Partial<VersionedEnvelope<T>>;
      if (
        parsed &&
        typeof parsed === 'object' &&
        parsed.version === version &&
        'data' in parsed &&
        parsed.data !== undefined
      ) {
        return parsed.data as T;
      }
      return initialValue;
    } catch {
      return initialValue;
    }
  }, [key, initialValue, version]);

  const [storedValue, setStoredValue] = useState<T>(readValue);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const envelope: VersionedEnvelope<T> = {
        version,
        updatedAt: new Date().toISOString(),
        data: storedValue,
      };
      window.localStorage.setItem(key, JSON.stringify(envelope));
    } catch {
      // Ignore storage quota or private-mode errors gracefully
    }
  }, [key, storedValue, version]);

  const resetValue = useCallback(() => {
    setStoredValue(initialValue);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(key);
      } catch {
        // Ignore storage errors
      }
    }
  }, [initialValue, key]);

  return [storedValue, setStoredValue, resetValue];
}
