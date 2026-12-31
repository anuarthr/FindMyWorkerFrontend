import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

// Vite completa la extensión de los imports del proyecto; Node no
registerHooks({
  resolve: (specifier, context, nextResolve) =>
    nextResolve(specifier === './orderHelpers' ? './orderHelpers.js' : specifier, context),
});

const { formatDecimal, formatNumber } = await import('./numberFormatters.js');

test('cada idioma lleva su separador, y los decimales que hagan falta', () => {
  assert.deepEqual([formatNumber('2.50', 'es'), formatNumber('2.50', 'en')], ['2,5', '2.5']);
  assert.deepEqual([formatNumber(6, 'es'), formatNumber(6, 'en')], ['6', '6']);
});

test('una calificación o una distancia siempre lleva un decimal', () => {
  assert.deepEqual([formatDecimal('4.00', 'es'), formatDecimal(4.75, 'en')], ['4,0', '4.8']);
});
