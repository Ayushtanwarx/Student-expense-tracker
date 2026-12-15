import { useCallback, useEffect, useState } from 'react';

/**
 * Custom React hook for persistent localStorage state.
 * Handles JSON parse failures, corrupted storage, and cross-tab updates cleanly.
 */
export function useLocalStorage<T>(
  key: string,
  initialValue: T | (() => T)
): [T, (value: T | ((prev: T) => T)) => void, () => void] {
  const readValue = useCallback((): T => {
    const fallback =
      typeof initialValue === 'function' ? (initialValue as () => T)() : initialValue;

    if (typeof window === 'undefined') {
      return fallback;
    }

    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) {
        return fallback;
      }
      return JSON.parse(raw) as T;
    } catch (error) {
      console.warn(`StudentSpend: Failed to parse localStorage key "${key}", using fallback.`, error);
      return fallback;
    }
  }, [key, initialValue]);

  const [storedValue, setStoredValue] = useState<T>(readValue);

  const setValue = useCallback(
    (value: T | ((prev: T) => T)) => {
      setStoredValue((prev) => {
        const nextValue = value instanceof Function ? value(prev) : value;
        try {
          if (typeof window !== 'undefined') {
            window.localStorage.setItem(key, JSON.stringify(nextValue));
          }
        } catch (error) {
          console.warn(`StudentSpend: Failed to save localStorage key "${key}".`, error);
        }
        return nextValue;
      });
    },
    [key]
  );

  const removeValue = useCallback(() => {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(key);
      }
    } catch (error) {
      console.warn(`StudentSpend: Failed to remove localStorage key "${key}".`, error);
    }
    const fallback =
      typeof initialValue === 'function' ? (initialValue as () => T)() : initialValue;
    setStoredValue(fallback);
  }, [key, initialValue]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === key) {
        setStoredValue(readValue());
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [key, readValue]);

  return [storedValue, setValue, removeValue];
}
