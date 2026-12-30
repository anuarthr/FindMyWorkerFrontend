import { useCallback, useEffect, useState } from 'react';
import { fetchAIEvaluations } from '../services/aiEvaluationsService';

/** Carga las mediciones de la IA. `refresh` vuelve a pedirlas tras un fallo. */
export const useAIEvaluations = () => {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ attempt: null, evaluations: null, error: null });

  useEffect(() => {
    let current = true;
    fetchAIEvaluations()
      .then((evaluations) => {
        if (current) setResult({ attempt, evaluations, error: null });
      })
      .catch((err) => {
        if (current) setResult({ attempt, evaluations: null, error: err.response?.status ?? 'network_error' });
      });
    return () => { current = false; };
  }, [attempt]);

  const refresh = useCallback(() => setAttempt((n) => n + 1), []);
  const { evaluations, error } = result;

  return { evaluations, error, loading: result.attempt !== attempt, refresh };
};
