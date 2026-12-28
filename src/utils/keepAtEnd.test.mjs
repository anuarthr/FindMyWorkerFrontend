// Pruebas de keepAtEnd con el corredor de Node (npm test), sin navegador: la lista y el
// observador de tamaño son falsos, y la prueba decide cuándo avisa cada uno.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { keepAtEnd } from './keepAtEnd.js';

const HEIGHT = 400;
const CONTENT = 2000;

/** Una lista que, como la del navegador, no se desplaza más allá de su contenido. */
class FakeList {
  offsetWidth = 366;
  offsetHeight = HEIGHT;
  scrollHeight = CONTENT;
  position = 0;
  onScroll = null;

  get clientHeight() { return this.offsetHeight; }

  get end() { return this.scrollHeight - this.offsetHeight; }

  get scrollTop() { return this.position; }

  set scrollTop(value) { this.position = Math.max(0, Math.min(value, this.end)); }

  addEventListener(type, listener) { this.onScroll = listener; }

  removeEventListener(type, listener) { if (this.onScroll === listener) this.onScroll = null; }
}

let resized; // lo que hace el observador al cambiar de tamaño, o null si nadie mira
globalThis.ResizeObserver = class {
  constructor(callback) { this.callback = callback; }

  observe() { resized = this.callback; }

  disconnect() { resized = null; }
};

let list;
let stop;
const scrollTo = (top) => { list.scrollTop = top; list.onScroll(); };
const resizeTo = (size) => { Object.assign(list, size); list.scrollTop = list.position; resized(); };

beforeEach(() => {
  list = new FakeList();
  stop = keepAtEnd(list);
});

test('quien está al final sigue viendo lo último cuando la lista encoge', () => {
  scrollTo(list.end);
  resizeTo({ offsetHeight: 324 });
  assert.equal(list.scrollTop, CONTENT - 324);
});

test('si encoge mientras baja al último mensaje, llega igual', () => {
  scrollTo(300);
  scrollTo(700);
  resizeTo({ offsetHeight: 324 });
  assert.equal(list.scrollTop, CONTENT - 324);
});

test('quien subió a leer se queda donde estaba', () => {
  scrollTo(list.end);
  scrollTo(700);
  scrollTo(900); // baja un poco, sin llegar al final
  resizeTo({ offsetHeight: 324 });
  assert.equal(list.scrollTop, 900);
});

test('si se llevó a un mensaje anterior, se queda en él', () => {
  stop();
  list.scrollTop = 900;
  stop = keepAtEnd(list, false);
  resizeTo({ offsetHeight: 324 });
  assert.equal(list.scrollTop, 900);
  // Y si después baja al final, vuelve a quedarse en lo último
  scrollTo(list.end);
  resizeTo({ offsetHeight: 250 });
  assert.equal(list.scrollTop, CONTENT - 250);
});

test('al volver al final, vuelve a quedarse en él', () => {
  scrollTo(list.end);
  scrollTo(700);
  scrollTo(list.end);
  resizeTo({ offsetHeight: 324 });
  assert.equal(list.scrollTop, CONTENT - 324);
});

test('al girar el teléfono no cuenta como subir lo que la mueve el navegador', () => {
  scrollTo(list.end);
  // Más estrecha y más alta: los mensajes ocupan más líneas y el navegador la deja más arriba
  Object.assign(list, { offsetWidth: 300, offsetHeight: 500, scrollHeight: 2600 });
  scrollTo(1000);
  resized();
  assert.equal(list.scrollTop, 2600 - 500);
});

test('si crece no la toca: puede estar bajando deslizándose', () => {
  scrollTo(700);
  resizeTo({ offsetHeight: 450 });
  assert.equal(list.scrollTop, 700);
});

test('al dejar de vigilarla no queda nada escuchando', () => {
  stop();
  assert.equal(list.onScroll, null);
  assert.equal(resized, null);
});
