import { useState, useEffect, useCallback } from 'react';
import { fetchAIQuality } from '../services/aiQualityService';

/**
 * Carga el panel de calidad de la IA para unos filtros y lo vuelve a cargar cuando cambian.
 * Expone loading, error (código HTTP o 'network_error'), data y un callback de refresco.
 * Mientras carga sigue dando las cifras anteriores. Si los filtros cambian antes de
 * que llegue una respuesta, esa respuesta se descarta.
 * Sin refresco automático: el backend admite 30 peticiones por minuto.
 * @param {{dateFrom: string, dateTo: string, promptVersion: string}} filters
 */
export const useAIQuality = ({ dateFrom, dateTo, promptVersion }) => {
  // Sube con «Actualizar» y vuelve a lanzar la carga
  const [attempt, setAttempt] = useState(0);
  const request = `${dateFrom}|${dateTo}|${promptVersion}|${attempt}`;
  const [result, setResult] = useState({ request: null, data: null, error: null, lastUpdated: null });

  useEffect(() => {
    let current = true;
    fetchAIQuality({ dateFrom, dateTo, promptVersion })
      .then((data) => {
        if (current) setResult({ request, data, error: null, lastUpdated: new Date() });
      })
      .catch((err) => {
        if (current) setResult({ request, data: null, error: err.response?.status ?? 'network_error', lastUpdated: null });
      });
    return () => { current = false; };
  }, [request, dateFrom, dateTo, promptVersion]);

  const refresh = useCallback(() => setAttempt((n) => n + 1), []);
  const { data, error, lastUpdated } = result;

  return { data, error, lastUpdated, loading: result.request !== request, refresh };
};
