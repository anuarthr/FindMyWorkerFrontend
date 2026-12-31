/**
 * Números como se escriben en el idioma de la interfaz: 2,5 en español y 2.5 en inglés.
 * Los importes no: son pesos, y van siempre como en Colombia (formatPesos).
 * @module utils/numberFormatters
 */

import { getDateLocale } from './orderHelpers';

/** @param {string} language - Idioma de i18next */
export const formatNumber = (value, language) => Number(value).toLocaleString(getDateLocale(language));

/** Una calificación o una distancia, siempre con un decimal: 4,0 */
export const formatDecimal = (value, language) =>
  Number(value).toLocaleString(getDateLocale(language), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
