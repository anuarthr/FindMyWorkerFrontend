// Pruebas de readApiErrors con el corredor de Node (npm test).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { readApiErrors } from './formErrors.js';

const answeredWith = (data) => ({ response: { data } });

test('si el backend explica el fallo, el mensaje general es el suyo', () => {
  const err = answeredWith({ detail: 'La cuenta está suspendida.', city: ['Es demasiado larga.'] });
  assert.deepEqual(readApiErrors(err, ['city'], 'Inténtalo de nuevo.'), {
    fields: { city: 'Es demasiado larga.' },
    general: 'La cuenta está suspendida.',
  });
});

test('si solo fallan campos, el mensaje general va vacío', () => {
  // Vacío y no undefined: con undefined los perfiles ponen encima su propio aviso
  const err = answeredWith({ city: ['Es demasiado larga.'] });
  assert.equal(readApiErrors(err, ['city'], 'Inténtalo de nuevo.').general, '');
  assert.equal(readApiErrors(err, ['city']).general, '');
});

test('si nada explica el fallo, el mensaje general es el fallback o queda en undefined', () => {
  for (const err of [new Error('Network Error'), answeredWith('<h1>Server Error (500)</h1>'), answeredWith({})]) {
    assert.equal(readApiErrors(err, ['city'], 'Inténtalo de nuevo.').general, 'Inténtalo de nuevo.');
    assert.equal(readApiErrors(err, ['city']).general, undefined);
  }
});
