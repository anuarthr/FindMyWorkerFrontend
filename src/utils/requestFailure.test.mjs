// Pruebas de la espera tras un 429 con el corredor de Node (npm test), con los textos de verdad.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import i18next from 'i18next';

import { minutesToWait } from './requestFailure.js';

const answeredWith = (headers) => ({ response: { status: 429, headers } });

test('los segundos de Retry-After pasan a minutos enteros, hacia arriba', () => {
  for (const [seconds, minutes] of [['1', 1], ['60', 1], ['61', 2], ['900', 15], ['3600', 60]]) {
    assert.equal(minutesToWait(answeredWith({ 'retry-after': seconds })), minutes);
  }
});

test('si no se puede leer cuánto hay que esperar, no hay minutos', () => {
  for (const headers of [undefined, {}, { 'retry-after': '0' }, { 'retry-after': 'Fri, 25 Dec 2026 10:00:00 GMT' }]) {
    assert.equal(minutesToWait(answeredWith(headers)), undefined);
  }
  assert.equal(minutesToWait(new Error('Network Error')), undefined);
});

test('los avisos dicen los minutos en los dos idiomas, y sin ellos la frase queda entera', async () => {
  const translation = (language) => JSON.parse(readFileSync(new URL(`../i18n/locales/${language}.json`, import.meta.url), 'utf8'));
  const i18n = i18next.createInstance();
  await i18n.init({ resources: { es: { translation: translation('es') }, en: { translation: translation('en') } } });

  for (const key of ['auth.tooManyAttempts', 'auth.tooManyRegistrations']) {
    for (const [lng, one, many, unknown] of [
      ['es', 'Espera 1 minuto y', 'Espera 15 minutos y', 'Espera un rato y'],
      ['en', 'Wait 1 minute and', 'Wait 15 minutes and', 'Wait a while and'],
    ]) {
      for (const [count, wait] of [[1, one], [15, many], [undefined, unknown]]) {
        assert.ok(i18n.t(key, { lng, count }).includes(wait), `${key} en ${lng} con ${count}`);
      }
    }
  }
});
