/**
 * Lo que se acordó en un chat (IA-05), escrito como lo lee una persona. Los valores de cada tema son
 * los de docs/FRONTEND_API_SPEC.md del backend, sección 8.3.
 * @module utils/agreementTexts
 */
import { getDateLocale } from './orderHelpers';
import { formatPesos } from './profileHelpers';

/**
 * El nombre de un tema. Uno que la web no conoce sale tal cual.
 * @example topicText('price', t) // "Precio"
 */
export const topicText = (topic, t) => t(`agreements.topics.${topic}`, { defaultValue: topic });

const priceText = ({ amounts, per }, t) => {
  const [from, to] = amounts.map(formatPesos);
  return t(`agreements.price.${per}`, { amount: to ? t('agreements.between', { from, to }) : from });
};

const dateText = ({ date }, t, language) => {
  // En hora local, como formatDay. El año solo hace falta si no es este.
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(getDateLocale(language), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: year === new Date().getFullYear() ? undefined : 'numeric',
  });
};

const hourText = (hour, t, language) => {
  const [hours, minutes] = hour.split(':').map(Number);
  const time = new Date(2000, 0, 1, hours, minutes).toLocaleTimeString(getDateLocale(language), {
    hour: 'numeric',
    minute: '2-digit',
  });
  // «la 1:30», pero «las 2:30»
  return t('agreements.hour', { count: hours % 12, time });
};

const timeText = ({ kind, hours }, t, language) => {
  const [from, to] = hours.map((hour) => hourText(hour, t, language));
  return kind === 'between' ? t('agreements.between', { from, to }) : t(`agreements.time.${kind}`, { hour: from });
};

const VALUE_TEXTS = {
  price: priceText,
  date: dateText,
  time: timeText,
  materials: ({ who }, t) => t(`agreements.materials.${who}`),
};

/**
 * @param {{topic: string, value: Object}} item - Un dato de readAgreements
 * @param {Function} t - Función de traducción de i18next
 * @param {string} language - Idioma de i18next
 * @returns {string|undefined} En minúscula. undefined si la web no conoce ese tema
 * @example valueText({topic: 'price', value: {amounts: [90000], per: 'job'}}, t, 'es') // "$90.000 por todo el trabajo"
 */
export const valueText = ({ topic, value }, t, language) => VALUE_TEXTS[topic]?.(value, t, language);
