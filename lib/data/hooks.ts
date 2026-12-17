"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { data, type Session, type Subscribe } from "./index";

type Loaded<T> = { value: T | null; failed: boolean; reload: () => Promise<void> };

/**
 * Loads a value, then again whenever it changes or the visitor comes back.
 * `load` and `subscribe` must stay the same between renders.
 */
export function useLive<T>(load: () => Promise<T>, subscribe: Subscribe): Loaded<T> {
  const [value, setValue] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const turn = ++latest.current;
    try {
      const next = await load();
      // A slower, older answer must not replace a newer one.
      if (turn !== latest.current) return;
      setValue(next);
      setFailed(false);
    } catch (error) {
      console.error(error);
      if (turn === latest.current) setFailed(true);
    }
  }, [load]);

  useEffect(() => {
    void reload();
    // Phones cut the live connection of an app that is not on screen.
    const onReturn = () => {
      if (document.visibilityState === "visible") void reload();
    };
    document.addEventListener("visibilitychange", onReturn);
    const unsubscribe = subscribe(() => void reload());
    return () => {
      document.removeEventListener("visibilitychange", onReturn);
      unsubscribe();
    };
  }, [reload, subscribe]);

  return { value, failed, reload };
}

export function useSession(): { session: Session | null; isAdmin: boolean } {
  const { value } = useLive(data.session.get, data.session.subscribe);
  return { session: value, isAdmin: value?.status === "ready" && value.isAdmin };
}
