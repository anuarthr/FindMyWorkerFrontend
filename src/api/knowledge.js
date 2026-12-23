import api from './axios';
import { withFailureCode } from '../utils/requestFailure';

/** Largo de la pregunta que acepta el backend */
export const QUESTION_LENGTH = { min: 5, max: 500 };

/**
 * Busca los textos que contestan una pregunta (IA-13): la ayuda de FindMyWorker y el
 * Estatuto del Consumidor, copiados tal cual y con el enlace a su fuente.
 * Contrato: docs/KNOWLEDGE_RAG.md del backend, «El endpoint».
 * @param {string} question - Dentro de QUESTION_LENGTH
 * @returns {Promise<{answered: boolean, passages: Array<{key: string, kind: 'app'|'ley', title: string, section: string, text: string, url: string, read_on: string}>}>}
 *   Los textos, con el más parecido primero. Si las fuentes no lo contestan, answered es
 *   false y no hay textos.
 * @throws {Error} con `code`: ver withFailureCode
 */
export const findPassages = async (question) => {
  try {
    const { data } = await api.post('/knowledge/', { question });
    return data;
  } catch (error) {
    throw withFailureCode(error);
  }
};
