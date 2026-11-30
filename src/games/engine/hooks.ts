import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { getMuted, subscribeMuted } from "./sound";

/** setTimeout helpers that are all cleared automatically on unmount. */
export function useTimers() {
  const ids = useRef(new Set<number>());

  useEffect(() => {
    const set = ids.current;
    return () => {
      set.forEach((id) => window.clearTimeout(id));
      set.clear();
    };
  }, []);

  const later = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      ids.current.delete(id);
      fn();
    }, ms);
    ids.current.add(id);
    return id;
  }, []);

  const cancel = useCallback((id: number | undefined) => {
    if (id === undefined) return;
    window.clearTimeout(id);
    ids.current.delete(id);
  }, []);

  const clearAll = useCallback(() => {
    ids.current.forEach((id) => window.clearTimeout(id));
    ids.current.clear();
  }, []);

  return { later, cancel, clearAll };
}

/** Re-renders every `ms` while active and returns the current time. */
export function useTicker(active: boolean, ms = 200) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setNow(Date.now()), ms);
    return () => window.clearInterval(id);
  }, [active, ms]);
  return now;
}

/** A ref that always holds the latest value (for timer callbacks). */
export function useLatest<T>(value: T) {
  const ref = useRef(value);
  useLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}

export function useMuted() {
  return useSyncExternalStore(subscribeMuted, getMuted);
}
