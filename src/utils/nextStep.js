/**
 * Qué toca ahora en una orden, a quién le toca y qué se puede hacer. Lo usan el inicio, la lista
 * de órdenes y la orden, para que las tres digan lo mismo.
 * @module utils/nextStep
 */

import { formatPesos } from './profileHelpers';

const mine = (step) => ({ step, isMine: true });
const theirs = (step) => ({ step, isMine: false });

const hasPrice = (order) => Number(order.agreed_price) > 0;

/**
 * Quien mira es el cliente de esa orden. No lo dice su cuenta: un trabajador también puede contratar
 * @param {Object|null} user - Cuenta con la sesión
 */
export const isClientOf = (order, user) => order.client === user?.id;

/**
 * @param {Object} order - Orden de la API. Un backend anterior no manda `pending_hours` ni `has_review`
 * @param {boolean} isClient - Quien mira es el cliente; si no, el trabajador
 * @returns {{step: string, isMine: boolean}} step: sus textos están en `nextStep`; isMine: le toca a quien mira
 */
export const nextStep = (order, isClient) => {
  switch (order.status) {
    case 'PENDING':
      return isClient ? theirs('waitAnswer') : mine('answer');
    case 'ACCEPTED':
    case 'IN_ESCROW':
      // En curso ya hubo horas: sin saber si alguna está por aprobar, no se puede decir qué toca
      if (order.status === 'IN_ESCROW' && order.pending_hours === undefined) return theirs('inProgress');
      if (Number(order.pending_hours) > 0) return isClient ? mine('approveHours') : theirs('waitApproval');
      if (!hasPrice(order)) return isClient ? theirs('waitHours') : mine('logHours');
      if (order.status === 'ACCEPTED') return isClient ? mine('pay') : theirs('waitPayment');
      return isClient ? mine('finish') : theirs('waitFinish');
    case 'COMPLETED':
      return isClient && order.has_review === false ? mine('review') : theirs('done');
    default:
      return theirs('cancelled');
  }
};

/** En qué estado deja la orden cada acción que lo cambia */
export const STATUS_AFTER = {
  accept: 'ACCEPTED',
  reject: 'CANCELLED',
  cancel: 'CANCELLED',
  pay: 'IN_ESCROW',
  finish: 'COMPLETED',
};

const ACTIONS_OF_STEP = {
  answer: ['accept', 'reject'],
  logHours: ['logHours'],
  approveHours: ['approveHours'],
  pay: ['pay'],
  finish: ['finish'],
  review: ['review'],
};

/**
 * Lo que puede hacer quien mira. Los textos de cada acción están en `orderActions`.
 * @returns {{main: string[], other: string[]}} main: lo que toca; other: lo que además se puede hacer
 */
export const orderActions = (order, isClient) => {
  const main = ACTIONS_OF_STEP[nextStep(order, isClient).step] || [];
  const possible = [
    isClient && order.status === 'ACCEPTED' && hasPrice(order) && 'pay',
    isClient && order.status === 'IN_ESCROW' && hasPrice(order) && 'finish',
    (order.status === 'ACCEPTED' || (isClient && order.status === 'PENDING')) && 'cancel',
    isClient && order.status === 'COMPLETED' && 'rehire',
  ];
  return { main, other: possible.filter((action) => action && !main.includes(action)) };
};

/** Con quién es la orden, vista por quien mira */
export const otherPerson = (order, isClient) =>
  isClient ? order.worker_name : order.client_name || order.client_email;

/**
 * El paso con sus textos, ya con el nombre, las horas y el importe.
 * @param {Function} t - Función de traducción
 * @returns {{step: string, isMine: boolean, title: string, hint: string}}
 */
export const describeStep = (order, isClient, t) => {
  const { step, isMine } = nextStep(order, isClient);
  const values = {
    name: otherPerson(order, isClient)?.split(' ')[0],
    hours: Number(order.pending_hours),
    amount: formatPesos(order.agreed_price),
  };
  return { step, isMine, title: t(`nextStep.${step}`, values), hint: t(`nextStep.${step}Hint`, values) };
};

const RECENT_MS = 14 * 24 * 60 * 60 * 1000;

/**
 * Lo que sigue abierto, primero lo que le toca a quien mira. Una orden terminada solo sale si
 * falta la reseña y es reciente: el recordatorio no se queda para siempre.
 * @param {Object[]} orders - De la más nueva a la más vieja
 * @param {Object|null} user - Cuenta con la sesión
 * @param {number} [now] - Reloj en milisegundos
 */
export const openOrders = (orders, user, now = Date.now()) => {
  const stepOf = (order) => nextStep(order, isClientOf(order, user));
  const open = orders.filter((order) =>
    ['PENDING', 'ACCEPTED', 'IN_ESCROW'].includes(order.status)
    || (stepOf(order).step === 'review' && now - new Date(order.updated_at) < RECENT_MS));
  const isMine = (order) => stepOf(order).isMine;
  return [...open.filter(isMine), ...open.filter((order) => !isMine(order))];
};
