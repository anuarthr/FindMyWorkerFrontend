// Lo que la portada y la demo enseñan sin pedir nada al servidor: si falta un texto o una barra
// no mide lo que dice su cifra, aquí se nota.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { DEMO_ACCOUNTS } from '../../config/demoAccounts.js';
import { RECORDING } from './assistantRecording.js';
import { MEASURED } from './measurements.js';

for (const language of ['es', 'en']) {
  const file = new URL(`../../i18n/locales/${language}.json`, import.meta.url);
  const { landing, auth, demo } = JSON.parse(readFileSync(file, 'utf8'));

  test(`cada función medida dice qué hace, qué se midió y qué no demuestra (${language})`, () => {
    for (const { key, results } of MEASURED) {
      for (const part of ['name', 'what', 'metric', 'limit']) assert.ok(landing.ai[key]?.[part], `${key}.${part}`);
      // Un modelo sale con su nombre; lo demás necesita texto
      for (const { name } of results) assert.ok(name.startsWith('gpt-') || landing.ai.by[name], name);
    }
  });

  test(`cada cuenta de ejemplo dice quién es y qué se puede probar (${language})`, () => {
    for (const { key } of DEMO_ACCOUNTS) assert.ok(auth[`demoRole_${key}`] && demo[`try_${key}`], key);
  });

  test(`la conversación grabada se lee entera (${language})`, () => {
    assert.ok(RECORDING.says[language]);
    for (const { name, meets, review } of RECORDING.options) assert.equal(Boolean(review?.[language]), meets !== null, name);
  });
}

test('cada barra mide lo que dice su cifra, y una sola es la de la aplicación', () => {
  for (const { key, results } of MEASURED) {
    assert.equal(results.filter(({ main }) => main).length, 1, key);
    for (const { value, total, percent, share } of results) {
      assert.equal(share, percent ? percent / 100 : value / (total ?? 1), key);
      assert.ok(share > 0 && share <= 1, key);
    }
  }
});
