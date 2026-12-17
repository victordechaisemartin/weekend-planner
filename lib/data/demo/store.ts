export type KeyValueStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export type Store<T> = {
  get: () => T;
  set: (next: T) => void;
  reset: () => void;
  subscribe: (onChange: () => void) => () => void;
  /** Re-reads what another tab has saved */
  refresh: () => void;
};

/**
 * Keeps one value in the browser. When storage is blocked or full, the value
 * still works but is forgotten when the page closes.
 */
export function createStore<T>(
  key: string,
  seed: () => T,
  isValid: (value: unknown) => value is T,
  storage: KeyValueStorage | null
): Store<T> {
  const listeners = new Set<() => void>();
  let current: T | undefined;

  function read(): T | undefined {
    try {
      const saved = storage?.getItem(key);
      const value: unknown = saved ? JSON.parse(saved) : undefined;
      return isValid(value) ? value : undefined;
    } catch {
      return undefined;
    }
  }
  function write(value: T) {
    current = value;
    try {
      storage?.setItem(key, JSON.stringify(value));
    } catch {
      // Storage is full or blocked: keep the value in memory only.
    }
  }
  const notify = () => listeners.forEach((listener) => listener());

  return {
    get() {
      if (current === undefined) {
        const saved = read();
        if (saved === undefined) write(seed());
        else current = saved;
      }
      return current as T;
    },
    set(next) {
      write(next);
      notify();
    },
    reset() {
      write(seed());
      notify();
    },
    subscribe(onChange) {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    refresh() {
      current = undefined;
      notify();
    },
  };
}
