import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

export const AppContext = createContext(null);

export function useApp() {
  return useContext(AppContext);
}

/**
 * Fetch hook. Refetches when `deps` change or when any mutation calls
 * `invalidate()`, so balances and statuses never drift from the server.
 */
export function useApi(fn, deps = [], { enabled = true } = {}) {
  const { version } = useApp();
  const [state, setState] = useState({ data: undefined, error: null, loading: enabled });
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const seq = useRef(0);

  const run = useCallback(() => {
    if (!enabled) return;
    const id = ++seq.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    fnRef
      .current()
      .then((data) => id === seq.current && setState({ data, error: null, loading: false }))
      .catch((error) => id === seq.current && setState((s) => ({ data: s.data, error, loading: false })));
  }, [enabled]);

  useEffect(run, [...deps, version, run]);
  return { ...state, reload: run };
}

export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() =>
    typeof matchMedia !== "undefined" ? matchMedia("(prefers-reduced-motion: reduce)").matches : false,
  );
  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

export function haptic(pattern = 10) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* unsupported */
  }
}
