import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client.js';

/**
 * Loads `path` and reloads whenever it changes. Earlier data stays available
 * while new data loads, so lists do not flicker as filters change.
 */
export function useFetch(path) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState({ key: null, data: null, error: null });
  const key = `${version}:${path}`;

  useEffect(() => {
    // Aborting stops a slow, outdated response from replacing a newer one.
    const controller = new AbortController();
    api
      .get(path, { signal: controller.signal })
      .then((data) => setResult({ key, data, error: null }))
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ key, data: null, error });
      });
    return () => controller.abort();
  }, [path, key]);

  const reload = useCallback(() => setVersion((current) => current + 1), []);
  return { data: result.data, error: result.error, loading: result.key !== key, reload };
}
