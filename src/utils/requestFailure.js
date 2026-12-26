/**
 * El fallo de una petición con su motivo en `code`, para que la pantalla elija el aviso
 * @param {Error} error - Error de axios
 * @param {Object} [others] - Otros estados que la pantalla distingue: {404: 'missing'}
 * @returns {Error} con `code`: 'throttled' (429), 'invalid' (400), los de `others` o 'failed' (lo demás)
 */
export const withFailureCode = (error, others) => {
  const failure = new Error(error.message);
  failure.code = { 429: 'throttled', 400: 'invalid', ...others }[error.response?.status] ?? 'failed';
  return failure;
};

/**
 * Minutos que pide esperar un 429. El navegador solo deja leer `Retry-After` si el backend lo permite.
 * @param {Error} error - Error de axios
 * @returns {number|undefined} undefined si no se sabe: el aviso se da entonces sin la cifra
 */
export const minutesToWait = (error) => Math.ceil(error.response?.headers?.['retry-after'] / 60) || undefined;
