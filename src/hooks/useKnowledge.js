import { useCallback, useState } from 'react';
import { findPassages } from '../api/knowledge';

/**
 * Estado de la ayuda con fuentes: la última pregunta y los textos que la contestan.
 * @module hooks/useKnowledge
 *
 * @returns {Object}
 * @returns {{question: string, answered: boolean, passages: Array}|null} result - De la última pregunta
 * @returns {boolean} searching - Hay una búsqueda en curso
 * @returns {string|null} errorCode - 'throttled', 'invalid' o 'failed'
 * @returns {Function} ask - ask(question); con una búsqueda en curso no se llama
 */
export const useKnowledge = () => {
  const [result, setResult] = useState(null);
  const [searching, setSearching] = useState(false);
  const [errorCode, setErrorCode] = useState(null);

  const ask = useCallback(async (question) => {
    setSearching(true);
    setErrorCode(null);
    setResult(null);
    try {
      const { answered, passages } = await findPassages(question);
      setResult({ question, answered, passages });
    } catch (error) {
      setErrorCode(error.code);
    } finally {
      setSearching(false);
    }
  }, []);

  return { result, searching, errorCode, ask };
};
