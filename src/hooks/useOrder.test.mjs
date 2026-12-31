// Pruebas de useOrder con el corredor de Node (npm test), sin navegador ni backend:
// el hook, sus lecturas y React son los de verdad; el cliente de axios y los textos, falsos.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { afterEach, beforeEach, mock, test } from 'node:test';

import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

const FAKES = {
  './axios': 'export default { get: (...request) => globalThis.fakeGet(...request) }',
  '../i18n': 'export default { t: (key) => key }',
};
registerHooks({
  resolve: (specifier, context, nextResolve) => {
    if (FAKES[specifier]) return { url: `data:text/javascript,${FAKES[specifier]}`, shortCircuit: true };
    // Vite completa la extensión de los imports del proyecto; Node no
    const fromApp = /^\.\.?\//.test(specifier) && !context.parentURL.includes('/node_modules/');
    return nextResolve(fromApp && !/\.\w+$/.test(specifier) ? `${specifier}.js` : specifier, context);
  },
});

const { useOrder } = await import('./useOrder.js');
const { listMyOrders } = await import('../api/orders.js');

// --- El servidor: lo que contesta cada ruta. Una lista de listas son páginas ---------
const ORDER = '/orders/7/';
const SUMMARY = `${ORDER}price-summary/`;
const HOURS = `${ORDER}work-hours/`;
const REVIEW = `${ORDER}review/`;

let server;
let held; // promesa que retiene las respuestas de lo que se pida mientras tanto

const fails = (status) => Object.assign(new Error(`HTTP ${status}`), { response: { status } });
globalThis.fakeGet = async (url, { params } = {}) => {
  const answer = server[url];
  await held;
  if (answer instanceof Error) throw answer;
  if (!Array.isArray(answer)) return { data: answer };
  assert.ok(params?.page <= answer.length, `${url} pide la página ${params?.page}`);
  return { data: { results: answer[params.page - 1], next: params.page < answer.length ? 'más' : null } };
};

// --- La pantalla: no pinta nada, solo guarda lo que le da el hook --------------------
const ignore = () => {};
const newContainer = () => {
  const node = { addEventListener: ignore, removeEventListener: ignore };
  return { ...node, nodeType: 1, nodeName: 'DIV', tagName: 'DIV', ownerDocument: { ...node, nodeType: 9 } };
};
globalThis.window = globalThis;
globalThis.HTMLIFrameElement = class {};
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
mock.method(console, 'error', ignore); // el hook apunta cada fallo en la consola

let screen;
let root;
const Screen = () => {
  screen = useOrder(7);
  return null;
};
const open = async () => {
  root = createRoot(newContainer());
  await act(async () => { root.render(createElement(Screen)); });
};
const hoursShown = () => screen.hours.map(({ id }) => id);

beforeEach(() => {
  held = undefined;
  // Así contesta un backend anterior: la orden no dice las horas por aprobar ni si hay reseña
  server = {
    [ORDER]: { id: 7, status: 'IN_ESCROW', agreed_price: '0.00' },
    [SUMMARY]: { agreed_price: 70000, total_hours_pending: 3 },
    [HOURS]: [[{ id: 1 }, { id: 2 }], [{ id: 3 }]],
  };
});
afterEach(() => act(() => root?.unmount()));

test('la orden sale con todas sus horas y con el importe y lo pendiente de su cuenta', async () => {
  await open();

  assert.deepEqual(hoursShown(), [1, 2, 3]);
  assert.equal(screen.order.agreed_price, 70000);
  assert.equal(screen.order.pending_hours, 3);
  assert.equal(screen.failure, null);
});

test('tras un cambio de estado se vuelve a leer todo, y lo que se pidió antes ya no vale', async () => {
  server[HOURS] = [[{ id: 1 }, { id: 2 }]];
  await open();
  const late = Promise.withResolvers();
  held = late.promise;
  await act(async () => { screen.reload(); }); // esta lectura lleva lo de ahora y llegará la última
  held = undefined;

  const done = { id: 7, status: 'COMPLETED', agreed_price: '105000.00', has_review: false };
  server = { [ORDER]: done, [SUMMARY]: { agreed_price: 105000, total_hours_pending: 0 }, [HOURS]: [[{ id: 1 }]] };
  await act(async () => { screen.setOrder(done); });
  await act(async () => { late.resolve(); });

  assert.equal(screen.order.status, 'COMPLETED');
  assert.equal(screen.order.agreed_price, 105000);
  assert.equal(screen.order.pending_hours, 0);
  assert.deepEqual(hoursShown(), [1]);
});

test('si una lectura falla se dice, y sigue en pantalla lo que había', async () => {
  await open();
  server[HOURS] = fails(500);
  await act(async () => { await screen.reload(); });

  assert.equal(screen.failure, 'error');
  assert.deepEqual(hoursShown(), [1, 2, 3]);
});

test('una orden que no existe o es de otras personas no se confunde con un fallo', async () => {
  for (const [status, failure] of [[404, 'missing'], [403, 'missing'], [500, 'error']]) {
    server[ORDER] = fails(status);
    await open();
    assert.equal(screen.order, null);
    assert.equal(screen.failure, failure);
  }
});

test('la reseña solo se pide de una terminada, y si no se puede leer la orden se ve igual', async () => {
  server[ORDER] = { id: 7, status: 'COMPLETED' };
  for (const [answer, hasReview] of [[{ id: 9 }, true], [fails(404), false], [fails(500), undefined]]) {
    server[REVIEW] = answer;
    await open();
    assert.equal(screen.failure, null);
    assert.equal(screen.order.has_review, hasReview);
  }
});

test('la lista de órdenes pide cada página por su número', async () => {
  server['/orders/list/'] = [[{ id: 3 }, { id: 2 }], [{ id: 1 }]];
  assert.deepEqual((await listMyOrders()).map(({ id }) => id), [3, 2, 1]);
});
