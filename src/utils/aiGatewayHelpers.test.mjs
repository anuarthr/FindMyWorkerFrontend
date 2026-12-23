// Pruebas de las cuentas del panel de la pasarela con el corredor de Node (npm test).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  chartData, formatMoment, modelName, orderDeployments, quotaShare, share, sortedOutcomes, stateInfo,
} from './aiGatewayHelpers.js';

const small = { id: 'groq:gpt-oss-20b', model: 'openai/gpt-oss-20b' };
const big = { id: 'groq:gpt-oss-120b', model: 'openai/gpt-oss-120b' };

test('quotaShare va de 0 a 1 y es null sin límite conocido', () => {
  assert.equal(quotaShare({ used: 45, limit: 90 }), 0.5);
  assert.equal(quotaShare({ used: 120, limit: 90 }), 1);
  assert.equal(quotaShare({ used: 0, limit: 0 }), 1);
  assert.equal(quotaShare({ used: 7, limit: null }), null);
});

test('share no divide entre cero', () => {
  assert.equal(share(1, 4), 0.25);
  assert.equal(share(0, 0), null);
});

test('modelName quita el prefijo del proveedor', () => {
  assert.equal(modelName('openai/gpt-oss-20b'), 'gpt-oss-20b');
  assert.equal(modelName('llama'), 'llama');
});

const roles = (deployments, routes) => orderDeployments(deployments, routes).map((d) => [d.id, d.primaryIn, d.backupIn]);

test('orderDeployments sigue el orden de las rutas y dice qué es cada modelo en cada función', () => {
  const routes = [
    { title: 'Pedidos', deployments: [small.id, big.id] },
    { title: 'Asistente', deployments: [small.id] },
    { title: 'Ayuda', deployments: [big.id] },
  ];
  assert.deepEqual(roles([big, small], routes), [
    [small.id, ['Pedidos', 'Asistente'], []],
    [big.id, ['Ayuda'], ['Pedidos']],
  ]);
});

test('orderDeployments deja al final a los que no están en ninguna ruta', () => {
  assert.deepEqual(roles([small, big], [{ title: 'Ayuda', deployments: [big.id] }]), [[big.id, ['Ayuda'], []], [small.id, [], []]]);
  assert.deepEqual(roles([small], [{ title: 'Ayuda', deployments: [] }]), [[small.id, [], []]]);
});

test('stateInfo distingue parados, disponibles y desconocidos', () => {
  assert.equal(stateInfo('ready').stopped, false);
  assert.equal(stateInfo('half_open').stopped, false);
  assert.equal(stateInfo('cooling_down').stopped, true);
  assert.equal(stateInfo('nuevo').known, false);
});

test('sortedOutcomes ordena de más a menos y marca las claves desconocidas', () => {
  assert.deepEqual(sortedOutcomes({ timeout: 1, ok: 9, raro: 2 }), [
    { key: 'ok', count: 9, known: true },
    { key: 'raro', count: 2, known: false },
    { key: 'timeout', count: 1, known: true },
  ]);
  assert.deepEqual(sortedOutcomes({}), []);
});

test('chartData da una serie por modelo y una fila por día', () => {
  const days = [
    { date: '2026-12-22', total: 3, answered: 3, turned_away: 0, calls: { [small.id]: 3 } },
    { date: '2026-12-23', total: 2, answered: 1, turned_away: 1, calls: { [small.id]: 1, [big.id]: 1 } },
  ];
  const { series, rows, hasCalls } = chartData(days, [small, big]);
  assert.deepEqual(series.map((s) => [s.key, s.name]), [['m0', 'gpt-oss-20b'], ['m1', 'gpt-oss-120b']]);
  assert.deepEqual(rows.map((r) => [r.m0, r.m1]), [[3, 0], [1, 1]]);
  assert.equal(hasCalls, true);
});

test('chartData sin llamadas lo dice', () => {
  const days = [{ date: '2026-12-23', total: 0, answered: 0, turned_away: 0, calls: { [small.id]: 0 } }];
  assert.equal(chartData(days, [small]).hasCalls, false);
});

test('formatMoment usa la zona que se le pide', () => {
  const text = formatMoment('2026-12-24T02:17:00-05:00', 'en-US', 'America/Bogota');
  assert.match(text, /Dec 24.*2:17/);
});
