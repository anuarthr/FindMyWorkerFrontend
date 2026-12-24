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

/**
 * Si un modelo puede redactar la respuesta con los textos. También es false si el backend no
 * contesta o aún no tiene la ruta: la página vale igual sin ella.
 * @returns {Promise<boolean>}
 */
export const canWriteAnswers = async () => {
  try {
    const { data } = await api.get('/knowledge/answer/');
    return data.available === true;
  } catch {
    return false;
  }
};

/**
 * Pide a un modelo que conteste la pregunta solo con los textos encontrados, y que los cite.
 * @param {string} question - Dentro de QUESTION_LENGTH
 * @returns {Promise<{status: 'written'|'not_in_sources'|'unavailable', sentences?: Array<{text: string, passages: string[]}>, passages: Array}>}
 *   sentences solo llega con 'written', y cada frase cita textos de passages por su key.
 *   Un fallo es otro 'unavailable': los textos ya están en la página.
 */
export const writeAnswer = async (question) => {
  try {
    const { data } = await api.post('/knowledge/answer/', { question });
    return data;
  } catch {
    return { status: 'unavailable', passages: [] };
  }
};
