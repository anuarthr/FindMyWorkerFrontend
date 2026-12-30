import { getDateLocale } from './orderHelpers';

/** Días que abarca el panel al abrirlo, hoy incluido (el mismo valor por defecto del backend) */
export const DEFAULT_DAYS = 30;

/**
 * Resta días a una fecha AAAA-MM-DD sin pasar por la hora local.
 * @example shiftDay('2026-12-15', -29) // "2026-11-16"
 */
export const shiftDay = (day, days) => {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, date + days)).toISOString().slice(0, 10);
};

/**
 * Formateadores de cifras en el idioma de la pantalla. Un valor que no llega
 * (`null`, sin datos) sale como `missingLabel`, nunca como 0.
 */
export const makeFormatters = (language, missingLabel) => {
  const locale = getDateLocale(language);
  const count = new Intl.NumberFormat(locale);
  const decimal = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const score = new Intl.NumberFormat(locale, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  // Como BarList: «66,7 %» en español y «66.7%» en inglés
  const percent = new Intl.NumberFormat(language, { style: 'percent', maximumFractionDigits: 1 });
  const seconds = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const compact = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 });
  const missing = (value) => value === null || value === undefined;

  return {
    count: (value) => (missing(value) ? missingLabel : count.format(value)),
    /** Una media de unidades enteras (tokens): sin decimales */
    whole: (value) => (missing(value) ? missingLabel : count.format(Math.round(value))),
    decimal: (value) => (missing(value) ? missingLabel : decimal.format(value)),
    percent: (value) => (missing(value) ? missingLabel : percent.format(value)),
    /** Una nota de 0 a 1: siempre con tres decimales, para que se puedan comparar */
    score: (value) => (missing(value) ? missingLabel : score.format(value)),
    compact: (value) => compact.format(value),
    /** Milisegundos: «850 ms» por debajo del segundo y «2,8 s» por encima */
    duration: (ms) => {
      if (missing(ms)) return missingLabel;
      return ms < 1000 ? `${count.format(Math.round(ms))} ms` : `${seconds.format(ms / 1000)} s`;
    },
    /** Día AAAA-MM-DD, corto: «10 dic» */
    day: (day) => {
      const [year, month, date] = day.split('-').map(Number);
      return new Date(year, month - 1, date).toLocaleDateString(locale, { day: 'numeric', month: 'short' });
    },
    /** Día AAAA-MM-DD, largo: «10 de diciembre de 2026» */
    longDay: (day) => {
      const [year, month, date] = day.split('-').map(Number);
      return new Date(year, month - 1, date).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
    },
  };
};
