import { useCallback, useEffect, useRef, useState } from 'react';
import { getIntakeConfig, interpretProblem } from '../api/intake';

/**
 * Estado de «Cuéntame qué pasa»: si el backend tiene el endpoint, sus ejemplos
 * y la última interpretación.
 * @module hooks/useProblemIntake
 *
 * @returns {Object}
 * @returns {'loading'|'available'|'unavailable'} status - Si se puede usar
 * @returns {Object|null} config - {examples, minChars, maxChars}
 * @returns {Object|null} result - Respuesta de POST /api/intake/
 * @returns {boolean} interpreting - Hay una interpretación en curso
 * @returns {string|null} errorCode - 'throttled', 'invalid' o 'failed'
 * @returns {Function} interpret - interpret(text)
 * @returns {Function} reset - Olvida el resultado y el error
 */
export const useProblemIntake = () => {
  const [status, setStatus] = useState('loading');
  const [config, setConfig] = useState(null);
  const [result, setResult] = useState(null);
  const [interpreting, setInterpreting] = useState(false);
  const [errorCode, setErrorCode] = useState(null);
  // Solo cuenta la última petición: una respuesta lenta no pisa a una más nueva.
  const latestCall = useRef(0);

  useEffect(() => {
    let active = true;
    getIntakeConfig().then((loaded) => {
      if (!active) return;
      setConfig(loaded);
      setStatus(loaded ? 'available' : 'unavailable');
    });
    return () => {
      active = false;
    };
  }, []);

  const interpret = useCallback(async (text) => {
    const call = ++latestCall.current;
    setInterpreting(true);
    setErrorCode(null);
    setResult(null);
    try {
      const data = await interpretProblem(text);
      if (call === latestCall.current) setResult(data);
    } catch (error) {
      if (call === latestCall.current) setErrorCode(error.code || 'failed');
    } finally {
      if (call === latestCall.current) setInterpreting(false);
    }
  }, []);

  const reset = useCallback(() => {
    latestCall.current += 1;
    setResult(null);
    setErrorCode(null);
    setInterpreting(false);
  }, []);

  return { status, config, result, interpreting, errorCode, interpret, reset };
};
