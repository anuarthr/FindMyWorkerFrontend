import { useState, useEffect, useCallback } from 'react';
import { fetchAIGateway } from '../services/aiGatewayService';

/**
 * Carga el panel de la pasarela para un rango de días, como useAIQuality: mientras
 * carga sigue dando las cifras anteriores, descarta las respuestas que llegan tarde
 * y no se refresca solo.
 * @param {number} days
 */
export const useAIGateway = (days) => {
  // Sube con «Actualizar» y vuelve a lanzar la carga
  const [attempt, setAttempt] = useState(0);
  const request = `${days}|${attempt}`;
  const [result, setResult] = useState({ request: null, data: null, error: null });

  useEffect(() => {
    let current = true;
    fetchAIGateway(days)
      .then((data) => {
        if (current) setResult({ request, data, error: null });
      })
      .catch((err) => {
        if (current) setResult({ request, data: null, error: err.response?.status ?? 'network_error' });
      });
    return () => { current = false; };
  }, [request, days]);

  const refresh = useCallback(() => setAttempt((n) => n + 1), []);
  const { data, error } = result;

  return { data, error, loading: result.request !== request, refresh };
};
