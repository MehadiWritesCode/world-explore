import { useCallback, useEffect, useState } from "react";
import { axiosInstances } from "./axiosInstances";

const memory = new Map();

const readCache = (url) => {
  if (memory.has(url)) return memory.get(url);
  try {
    const raw = sessionStorage.getItem("we:" + url);
    if (raw) {
      const data = JSON.parse(raw);
      memory.set(url, data);
      return data;
    }
  } catch {
    /* ignore */
  }
  return null;
};

const writeCache = (url, data) => {
  memory.set(url, data);
  try {
    sessionStorage.setItem("we:" + url, JSON.stringify(data));
  } catch {
    /* storage full / blocked */
  }
};

// Fetches on url change, serves cached data instantly, and exposes retry()
export const useFetch = (url) => {
  const [data, setData] = useState(() => (url ? readCache(url) : null));
  const [loading, setLoading] = useState(() => (url ? !readCache(url) : false));
  const [error, setError] = useState(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!url) return;
    const cached = tick === 0 ? readCache(url) : null;
    if (cached) {
      setData(cached);
      setLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    axiosInstances
      .get(url, { signal: controller.signal })
      .then((res) => {
        writeCache(url, res.data);
        setData(res.data);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        const status = err.response?.status;
        setError(
          status === 404
            ? "Data not found (404)."
            : err.code === "ECONNABORTED"
              ? "The server took too long to respond (timeout)."
              : status
                ? `Server error (${status}).`
                : "Network problem - check your internet connection or API access.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [url, tick]);

  const retry = useCallback(() => setTick((t) => t + 1), []);
  return { data, loading, error, retry };
};
