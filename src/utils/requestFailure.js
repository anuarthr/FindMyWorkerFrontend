/**
 * El fallo de una petición con su motivo en `code`, para que la pantalla elija el aviso
 * @param {Error} error - Error de axios
 * @returns {Error} con `code`: 'throttled' (429), 'invalid' (400) o 'failed' (lo demás)
 */
export const withFailureCode = (error) => {
  const status = error.response?.status;
  const failure = new Error(error.message);
  failure.code = status === 429 ? 'throttled' : status === 400 ? 'invalid' : 'failed';
  return failure;
};
