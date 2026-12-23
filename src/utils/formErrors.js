/**
 * Utilidades para validar formularios y leer los errores del backend
 * @module utils/formErrors
 */

export const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

/**
 * Reparte la respuesta de error del backend (Django REST) entre los campos del
 * formulario y un mensaje general, sin enseñar nombres internos como `hours`.
 * @param {Error} err - Error de axios
 * @param {string[]} fields - Campos que el formulario sabe enseñar
 * @param {string} [fallback] - Mensaje si la respuesta no explica nada. Sin él, `general`
 *   queda en undefined y quien llama elige el mensaje
 * @returns {{fields: Object, general: (string|undefined)}}
 */
export const readApiErrors = (err, fields, fallback) => {
  const data = err?.response?.data;
  if (!data || typeof data !== 'object') return { fields: {}, general: fallback };

  const text = (value) => [value].flat().filter((v) => typeof v === 'string').join(' ');
  const byField = {};
  const rest = [];
  Object.entries(data).forEach(([key, value]) => {
    const message = text(value);
    if (!message) return;
    if (fields.includes(key)) byField[key] = message;
    else rest.push(message);
  });

  const hasFieldErrors = Object.keys(byField).length > 0;
  return { fields: byField, general: rest.join('\n') || (hasFieldErrors ? '' : fallback) };
};
