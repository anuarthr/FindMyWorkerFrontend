import { useEffect, useState } from 'react';
import { getReader, readAgreements } from '../api/agreements';

/**
 * Lo que se acordó en el chat de una orden. La lectura solo sale cuando la persona la pide y, si la
 * hace un modelo, después de avisarla.
 * @module hooks/useAgreements
 *
 * @param {number} orderId - ID de la orden
 * @param {number} [lastMessageId] - El mensaje más reciente del chat
 * @returns {Object}
 * @returns {boolean} available - Se puede pedir: el backend tiene la ruta
 * @returns {string} status - 'idle', 'checking' (mira quién leerá), 'warning' (leerá un modelo y falta
 *   que la persona siga), 'reading', 'done' o 'failed'
 * @returns {string} [reader] - Quién lee, con 'reading': ver getReader
 * @returns {Object} [result] - La respuesta, con 'done': ver readAgreements
 * @returns {boolean} outdated - Hay mensajes posteriores a esa lectura
 * @returns {Error} [error] - El fallo, con 'failed'
 * @returns {Function} start - Empieza una lectura
 * @returns {Function} accept - Sigue con ella después del aviso
 */
export const useAgreements = (orderId, lastMessageId) => {
  const [available, setAvailable] = useState(false);
  const [state, setState] = useState({ status: 'idle' });

  useEffect(() => {
    let active = true;
    getReader(orderId).then(
      () => {
        if (active) setAvailable(true);
      },
      () => {}, // sin la ruta, o sin respuesta, no se ofrece
    );
    return () => {
      active = false;
    };
  }, [orderId]);

  const read = async (reader) => {
    setState({ status: 'reading', reader });
    const result = await readAgreements(orderId);
    setState({ status: 'done', result, readUpTo: lastMessageId });
  };

  const start = async () => {
    setState({ status: 'checking' });
    // Se pregunta otra vez: el chat puede llevar horas abierto y ahora leer un modelo
    const reader = await getReader(orderId);
    if (reader === 'model') setState({ status: 'warning' });
    else await read(reader);
  };

  const orFail = (action) => () => action().catch((error) => setState({ status: 'failed', error }));

  return {
    ...state,
    available,
    outdated: state.status === 'done' && lastMessageId > state.readUpTo,
    start: orFail(start),
    accept: orFail(() => read('model')),
  };
};
