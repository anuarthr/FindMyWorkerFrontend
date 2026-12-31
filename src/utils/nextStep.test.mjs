import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

registerHooks({
  resolve: (specifier, context, nextResolve) => (specifier === './profileHelpers'
    ? { url: 'data:text/javascript,export const formatPesos = (value) => "COP " + Number(value)', shortCircuit: true }
    : nextResolve(specifier, context)),
});

const { STATUS_AFTER, describeStep, isClientOf, nextStep, openOrders, orderActions, otherPerson } = await import('./nextStep.js');

const order = (status, extra) => ({
  status, client: 1, agreed_price: '0.00', pending_hours: 0, has_review: false, worker_name: 'Carlos Ramírez', client_name: 'Ana Torres', ...extra,
});
const CLIENT = { id: 1, role: 'CLIENT' };
const WORKER = { id: 2, role: 'WORKER' };
const PRICE = { agreed_price: '70000.00' };

// [orden, lo que ve el cliente, lo que ve el trabajador]; con * le toca a quien mira
const CASES = [
  [order('PENDING'), 'waitAnswer', 'answer*'],
  [order('ACCEPTED'), 'waitHours', 'logHours*'],
  [order('ACCEPTED', { pending_hours: 3 }), 'approveHours*', 'waitApproval'],
  [order('ACCEPTED', PRICE), 'pay*', 'waitPayment'],
  [order('ACCEPTED', { ...PRICE, pending_hours: 3 }), 'approveHours*', 'waitApproval'],
  [order('IN_ESCROW', PRICE), 'finish*', 'waitFinish'],
  [order('IN_ESCROW', { ...PRICE, pending_hours: 2 }), 'approveHours*', 'waitApproval'],
  // Se retiró la aprobación de lo que había: sin importe, el backend no deja terminarla
  [order('IN_ESCROW'), 'waitHours', 'logHours*'],
  [order('COMPLETED', PRICE), 'review*', 'done'],
  [order('COMPLETED', { ...PRICE, has_review: true }), 'done', 'done'],
  [order('CANCELLED'), 'cancelled', 'cancelled'],
];

test('en cada estado, el paso y a quién le toca', () => {
  for (const [item, client, worker] of CASES) {
    const seen = [true, false].map((isClient) => {
      const { step, isMine } = nextStep(item, isClient);
      return step + (isMine ? '*' : '');
    });
    assert.deepEqual(seen, [client, worker], JSON.stringify(item));
  }
});

test('con un backend que no manda las horas por aprobar ni la reseña, no afirma lo que no sabe', () => {
  const old = (status, price) => ({ status, agreed_price: price });
  for (const isClient of [true, false]) {
    for (const price of ['0.00', '70000.00']) {
      assert.deepEqual(nextStep(old('IN_ESCROW', price), isClient), { step: 'inProgress', isMine: false });
    }
  }
  assert.deepEqual(nextStep(old('COMPLETED', '70000.00'), true), { step: 'done', isMine: false });
  // Con las primeras horas la orden pasa a «en curso»: una aceptada todavía no las tiene
  assert.equal(nextStep(old('ACCEPTED', '0.00'), true).step, 'waitHours');
});

test('el cliente es quien pidió el trabajo, aunque su cuenta sea de trabajador', () => {
  const item = order('PENDING', { client: WORKER.id });
  assert.equal(isClientOf(item, WORKER), true);
  assert.equal(isClientOf(item, CLIENT), false);
  assert.equal(isClientOf(item, null), false);
  assert.deepEqual(openOrders([order('ACCEPTED', { id: 1 }), { ...item, id: 2 }], WORKER).map(({ id }) => id), [1, 2]);
});

test('a quien le toca siempre tiene un botón para hacerlo, y a quien espera no se le pide nada', () => {
  for (const [item] of CASES) {
    for (const isClient of [true, false]) {
      assert.equal(orderActions(item, isClient).main.length > 0, nextStep(item, isClient).isMine, JSON.stringify(item));
    }
  }
});

// Los cambios de estado que acepta el backend y quién puede hacerlos (orders/permissions.py)
const ALLOWED = {
  client: { PENDING: ['CANCELLED'], ACCEPTED: ['IN_ESCROW', 'CANCELLED'], IN_ESCROW: ['COMPLETED'], COMPLETED: [], CANCELLED: [] },
  worker: { PENDING: ['ACCEPTED', 'CANCELLED'], ACCEPTED: ['CANCELLED'], IN_ESCROW: [], COMPLETED: [], CANCELLED: [] },
};

test('ningún botón pide un cambio que el backend rechaza', () => {
  for (const [item] of CASES) {
    for (const role of ['client', 'worker']) {
      const { main, other } = orderActions(item, role === 'client');
      for (const action of [...main, ...other]) {
        const after = STATUS_AFTER[action];
        if (!after) continue;
        assert.ok(ALLOWED[role][item.status].includes(after), `${role}: ${action} desde ${item.status}`);
        // Sin horas aprobadas no hay nada que pagar, y el backend no deja terminar
        if (['pay', 'finish'].includes(action)) assert.ok(Number(item.agreed_price) > 0, `${action} sin importe`);
      }
    }
  }
});

test('además de lo que toca: pagar o terminar con lo ya aprobado, y cancelar mientras se pueda', () => {
  assert.deepEqual(orderActions(order('ACCEPTED', { ...PRICE, pending_hours: 3 }), true),
    { main: ['approveHours'], other: ['pay', 'cancel'] });
  assert.deepEqual(orderActions(order('IN_ESCROW', { ...PRICE, pending_hours: 3 }), true),
    { main: ['approveHours'], other: ['finish'] });
  assert.deepEqual(orderActions(order('ACCEPTED'), false), { main: ['logHours'], other: ['cancel'] });
  assert.deepEqual(orderActions(order('PENDING'), false), { main: ['accept', 'reject'], other: [] });
  assert.deepEqual(orderActions(order('IN_ESCROW', PRICE), false), { main: [], other: [] });
  assert.deepEqual(orderActions(order('PENDING'), true), { main: [], other: ['cancel'] });
  assert.deepEqual(orderActions(order('COMPLETED', PRICE), true), { main: ['review'], other: ['rehire'] });
});

test('cada paso y cada acción tienen sus textos en los dos idiomas', () => {
  const seen = CASES.flatMap(([item]) => [true, false].map((isClient) => [item, isClient]));
  const steps = new Set([...seen.map((view) => nextStep(...view).step), 'inProgress']);
  const actions = new Set(seen.flatMap((view) => Object.values(orderActions(...view)).flat()));

  for (const language of ['es', 'en']) {
    const texts = JSON.parse(readFileSync(new URL(`../i18n/locales/${language}.json`, import.meta.url), 'utf8'));
    for (const step of steps) {
      assert.ok(texts.nextStep[step] && texts.nextStep[`${step}Hint`], `${language}: ${step}`);
    }
    for (const action of actions) {
      const needed = STATUS_AFTER[action] ? ['button', 'title', 'message', 'confirm', 'done', 'error'] : ['button'];
      for (const key of needed) assert.ok(texts.orderActions[action]?.[key], `${language}: ${action}.${key}`);
    }
    assert.ok(texts.orderActions.finish.messageWithPending, language);
  }
});

test('el texto lleva el nombre de la otra persona, o su correo si no hay más, las horas y el importe', () => {
  const t = (key, values) => [key, values.name, values.hours, values.amount].join(' ');
  const item = order('ACCEPTED', { ...PRICE, pending_hours: 2.5 });

  assert.equal(describeStep(item, true, t).title, 'nextStep.approveHours Carlos 2.5 COP 70000');
  assert.equal(describeStep(item, false, t).hint, 'nextStep.waitApprovalHint Ana 2.5 COP 70000');
  assert.equal(otherPerson({ client_email: 'ana@example.test' }, false), 'ana@example.test');
});

test('en el inicio salen las abiertas, primero lo propio, y la reseña que falta solo si es reciente', () => {
  const now = Date.parse('2026-12-29T12:00:00Z');
  const orders = [
    order('ACCEPTED', { id: 1 }),
    order('COMPLETED', { id: 2, updated_at: '2026-12-20T12:00:00Z' }),
    order('COMPLETED', { id: 3, updated_at: '2026-11-01T12:00:00Z' }),
    order('CANCELLED', { id: 4 }),
    order('IN_ESCROW', { id: 5, ...PRICE }),
    order('COMPLETED', { id: 6, updated_at: '2026-12-20T12:00:00Z', has_review: true }),
  ];
  const ids = (user) => openOrders(orders, user, now).map(({ id }) => id);

  assert.deepEqual(ids(CLIENT), [2, 5, 1]);
  assert.deepEqual(ids(WORKER), [1, 5]);
});
