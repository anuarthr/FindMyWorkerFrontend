// Pruebas de cómo se escribe cada dato de «¿qué acordamos?» con el corredor de Node (npm test),
// con los textos de verdad y todos los valores que puede mandar el backend.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

import i18next from 'i18next';

registerHooks({
  resolve: (specifier, context, nextResolve) => {
    // La dirección del backend sale de import.meta.env, que solo existe en Vite
    if (specifier === '../config/constants') return { url: 'data:text/javascript,export const API_CONFIG = {}', shortCircuit: true };
    const extension = /^\.\/\w+$/.test(specifier) ? '.js' : '';
    return nextResolve(specifier + extension, context);
  },
});
const { topicText, valueText } = await import('./agreementTexts.js');

const translation = (language) => JSON.parse(readFileSync(new URL(`../i18n/locales/${language}.json`, import.meta.url), 'utf8'));
const i18n = i18next.createInstance();
await i18n.init({
  resources: { es: { translation: translation('es') }, en: { translation: translation('en') } },
  interpolation: { escapeValue: false },
});
// Las horas llevan espacios que no se parten: «8:00 a. m.»
const write = (topic, value, language) => valueText({ topic, value }, i18n.getFixedT(language), language).replace(/\s/g, ' ');

const YEAR = new Date().getFullYear();
const VALUES = [
  ['price', { amounts: [90000], per: 'job' }, '$90.000 por todo el trabajo', '$90.000 for the whole job'],
  ['price', { amounts: [80000, 120000], per: 'job' }, 'entre $80.000 y $120.000 por todo el trabajo', 'between $80.000 and $120.000 for the whole job'],
  ['price', { amounts: [35000], per: 'hour' }, '$35.000 por hora', '$35.000 per hour'],
  ['price', { amounts: [150000], per: 'day' }, '$150.000 por día', '$150.000 per day'],
  ['price', { amounts: [12000], per: 'meter' }, '$12.000 por metro', '$12.000 per meter'],
  ['price', { amounts: [25000], per: 'unit' }, '$25.000 por unidad', '$25.000 per unit'],
  ['time', { kind: 'at', hours: ['08:00'] }, 'a las 8:00 a. m.', 'at 8:00 AM'],
  ['time', { kind: 'at', hours: ['13:30'] }, 'a la 1:30 p. m.', 'at 1:30 PM'],
  ['time', { kind: 'at', hours: ['12:00'] }, 'a las 12:00 p. m.', 'at 12:00 PM'],
  ['time', { kind: 'after', hours: ['14:00'] }, 'a partir de las 2:00 p. m.', 'from 2:00 PM on'],
  ['time', { kind: 'before', hours: ['01:00'] }, 'antes de la 1:00 a. m.', 'before 1:00 AM'],
  ['time', { kind: 'between', hours: ['11:00', '13:00'] }, 'entre las 11:00 a. m. y la 1:00 p. m.', 'between 11:00 AM and 1:00 PM'],
  ['time', { kind: 'morning', hours: [] }, 'por la mañana', 'in the morning'],
  ['time', { kind: 'afternoon', hours: [] }, 'por la tarde', 'in the afternoon'],
  ['time', { kind: 'evening', hours: [] }, 'por la noche', 'in the evening'],
  ['materials', { who: 'included' }, 'los pone el trabajador y van en el precio', 'the worker brings them and they are in the price'],
  ['materials', { who: 'apart' }, 'los pone el trabajador y se pagan aparte', 'the worker brings them and they are paid separately'],
  ['materials', { who: 'client' }, 'los pone el cliente', 'the client brings them'],
];

test('cada valor se escribe en los dos idiomas', () => {
  for (const [topic, value, inSpanish, inEnglish] of VALUES) {
    assert.equal(write(topic, value, 'es'), inSpanish);
    assert.equal(write(topic, value, 'en'), inEnglish);
  }
});

test('el día lleva el de la semana, y el año solo si no es este', () => {
  assert.match(write('date', { date: `${YEAR}-11-14` }, 'es'), /^(lunes|martes|miércoles|jueves|viernes|sábado|domingo), 14 de noviembre$/);
  assert.match(write('date', { date: `${YEAR}-11-14` }, 'en'), /^\w+day, November 14$/);
  assert.equal(write('date', { date: '2099-01-02' }, 'es'), 'viernes, 2 de enero de 2099');
  assert.equal(write('date', { date: '2099-01-02' }, 'en'), 'Friday, January 2, 2099');
});

test('un tema que la web no conoce sale tal cual y sin valor', () => {
  const t = i18n.getFixedT('es');
  assert.equal(topicText('price', t), 'Precio');
  assert.equal(topicText('guarantee', t), 'guarantee');
  assert.equal(valueText({ topic: 'guarantee', value: { months: 3 } }, t, 'es'), undefined);
});
