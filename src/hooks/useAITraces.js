import { useState, useEffect, useCallback } from 'react';
import { fetchAITrace, fetchAITraces } from '../services/aiTracesService';

/**
 * Pide algo cada vez que cambia `key`, como useAIGateway: mientras carga sigue dando lo
 * anterior, descarta las respuestas que llegan tarde y no se refresca solo.
 */
const useRequest = (fetchIt, key) => {
  // Sube con «Actualizar» y vuelve a lanzar la carga
  const [attempt, setAttempt] = useState(0);
  const request = `${key}|${attempt}`;
  const [result, setResult] = useState({ request: null, key: null, data: null, error: null });

  useEffect(() => {
    let current = true;
    fetchIt(key)
      .then((data) => {
        if (current) setResult({ request, key, data, error: null });
      })
      .catch((err) => {
        if (current) setResult({ request, key, data: null, error: err.response?.status ?? 'network_error' });
      });
    return () => { current = false; };
  }, [fetchIt, request, key]);

  const refresh = useCallback(() => setAttempt((n) => n + 1), []);

  return {
    data: result.data,
    // El error de otra página o de otro filtro no dice nada de lo que se está pidiendo ahora
    error: result.key === key ? result.error : null,
    loading: result.request !== request,
    refresh,
  };
};

/** @param {string} query - Filtros y página, como los escribe `writeFilters` */
export const useAITraces = (query) => useRequest(fetchAITraces, query);

/** @param {string} id */
export const useAITrace = (id) => useRequest(fetchAITrace, id);
