import { useCallback, useEffect, useRef, useState } from 'react';
import { canWriteAnswers, findPassages, writeAnswer } from '../api/knowledge';

/**
 * Estado de la ayuda con fuentes: la última pregunta, los textos que se le parecen y, si el
 * backend puede, la respuesta que redacta un modelo con ellos.
 * @module hooks/useKnowledge
 *
 * @returns {Object}
 * @returns {boolean} writes - La pregunta se manda también a un modelo, que redacta la respuesta
 * @returns {{question: string, passages: Array, answer: Object|null}|null} result - De la última
 *   pregunta. answer es null si no se redacta, y si no {status, sentences}: 'writing' mientras
 *   llega y después lo que diga writeAnswer
 * @returns {boolean} searching - Hay una búsqueda en curso
 * @returns {string|null} errorCode - 'throttled', 'invalid' o 'failed'
 * @returns {Function} ask - ask(question); con una búsqueda en curso no se llama
 */
export const useKnowledge = () => {
  const [writes, setWrites] = useState(false);
  const [result, setResult] = useState(null);
  const [searching, setSearching] = useState(false);
  const [errorCode, setErrorCode] = useState(null);
  // Se puede preguntar otra cosa mientras se redacta: la respuesta que llega tarde no cuenta
  const latestCall = useRef(0);

  useEffect(() => {
    let active = true;
    canWriteAnswers().then((can) => {
      if (active) setWrites(can);
    });
    return () => {
      active = false;
    };
  }, []);

  const ask = useCallback(async (question) => {
    const call = ++latestCall.current;
    setSearching(true);
    setErrorCode(null);
    setResult(null);
    try {
      const { passages } = await findPassages(question);
      if (!writes) {
        setResult({ question, passages, answer: null });
        return;
      }
      // Sin textos se espera al modelo: lee también los que se parecen menos y puede encontrarla
      if (passages.length) {
        setResult({ question, passages, answer: { status: 'writing' } });
        setSearching(false);
      }
      const answer = await writeAnswer(question);
      if (call !== latestCall.current) return;
      setResult({ question, passages: answer.status === 'written' ? answer.passages : passages, answer });
    } catch (error) {
      setErrorCode(error.code);
    } finally {
      if (call === latestCall.current) setSearching(false);
    }
  }, [writes]);

  return { writes, result, searching, errorCode, ask };
};
