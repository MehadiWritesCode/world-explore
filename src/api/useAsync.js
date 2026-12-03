import { useCallback, useEffect, useRef, useState } from "react";
import { describeError } from "./describeError";

const TTL = 24 * 60 * 60 * 1000; // cache for 24h to save the free monthly request quota
const memory = new Map();

const readCache = (key) => {
  if (!key) return null;
  if (memory.has(key)) return memory.get(key);
  try {
    const raw = localStorage.getItem("we:v5:" + key);
    if (raw) {
      const { t, data } = JSON.parse(raw);
      if (Date.now() - t < TTL) {
        memory.set(key, data);
        return data;
      }
    }
  } catch {
    /* storage blocked or corrupted: ignore */
  }
  return null;
};

const writeCache = (key, data) => {
  memory.set(key, data);
  try {
    localStorage.setItem(
      "we:v5:" + key,
      JSON.stringify({ t: Date.now(), data }),
    );
  } catch {
    /* storage full or blocked: ignore */
  }
};

// Runs fn(signal) when `key` changes. Serves cached data instantly. Pass key=null to skip.
export const useAsync = (key, fn) => {
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const [data, setData] = useState(() => readCache(key));
  const [loading, setLoading] = useState(() => !!key && !readCache(key));
  const [error, setError] = useState(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!key) {
      setData(null);
      setLoading(false);
      return;
    }

    const cached = tick === 0 ? readCache(key) : null;
    if (cached) {
      setData(cached);
      setError(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setData(null);
    setLoading(true);
    setError(null);

    fnRef
      .current(controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        writeCache(key, result);
        setData(result);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(describeError(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [key, tick]);

  const retry = useCallback(() => setTick((t) => t + 1), []);
  return { data, loading, error, retry };
};
