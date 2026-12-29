// Pruebas de «¿qué acordamos?» en la ventana del chat con el corredor de Node (npm test), sin
// navegador ni backend. La ventana, los textos y React son los de verdad. El servidor, el socket y
// el documento son de mentira: el documento tiene lo justo para pintar, pulsar, enfocar y desplazar.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { afterEach, beforeEach, test } from 'node:test';

import i18next from 'i18next';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { initReactI18next } from 'react-i18next';
import { MemoryRouter } from 'react-router-dom';
import { transformWithEsbuild } from 'vite';

// --- Lo que en la web resuelve Vite: imports sin extensión, JSX e import.meta.env ---
const FAKES = {
  './axios': 'export default globalThis.fakeApi;',
  '../api/axios': 'export default globalThis.fakeApi;',
  '../config/constants': `
    export const API_CONFIG = { WS_URL: 'ws://api.test' };
    export const STORAGE_KEYS = { ACCESS_TOKEN: 'access_token' };`,
  '../i18n': 'export default globalThis.fakeI18n;',
  'react-hot-toast': 'export default { error: (text) => globalThis.toasts.push(text) };',
};
const components = new Map();
for (const folder of ['./', '../ui/', '../../context/']) {
  for (const name of readdirSync(new URL(folder, import.meta.url)).filter((file) => file.endsWith('.jsx'))) {
    const url = new URL(folder + name, import.meta.url);
    const { code } = await transformWithEsbuild(readFileSync(url, 'utf8'), name, { jsx: 'automatic' });
    components.set(url.href, code);
  }
}
registerHooks({
  resolve: (specifier, context, nextResolve) => {
    const fromApp = !context.parentURL?.includes('/node_modules/');
    if (fromApp && FAKES[specifier]) return { url: `data:text/javascript,${encodeURIComponent(FAKES[specifier])}`, shortCircuit: true };
    if (!fromApp || !specifier.startsWith('.') || /\.\w+$/.test(specifier)) return nextResolve(specifier, context);
    const file = ['.js', '.jsx'].map((ext) => new URL(specifier + ext, context.parentURL)).find((url) => existsSync(url));
    return nextResolve(file.href, context);
  },
  load: (url, context, nextLoad) => (
    components.has(url) ? { format: 'module', source: components.get(url), shortCircuit: true } : nextLoad(url, context)
  ),
});

// --- El documento -------------------------------------------------------------------
const ROW = 100; // lo que mide de alto cada mensaje
let listHeight; // lo que mide de alto la lista

class FakeElement {
  nodeType = 1;
  parentNode = null;
  childNodes = [];
  attributes = {};
  style = {};
  position = 0;

  constructor(name) { this.nodeName = name.toUpperCase(); }

  get tagName() { return this.nodeName; }

  get ownerDocument() { return document; }

  get firstChild() { return this.childNodes[0] ?? null; }

  get lastChild() { return this.childNodes.at(-1) ?? null; }

  get textContent() { return this.childNodes.map((node) => node.nodeValue ?? node.textContent).join(''); }

  set textContent(text) {
    this.childNodes = [];
    if (text) this.appendChild(document.createTextNode(text));
  }

  setAttribute(name, value) { this.attributes[name] = `${value}`; }

  removeAttribute(name) { delete this.attributes[name]; }

  addEventListener() {}

  removeEventListener() {}

  appendChild(node) { return this.insertBefore(node, null); }

  insertBefore(node, next) {
    node.parentNode?.removeChild(node);
    this.childNodes.splice(next ? this.childNodes.indexOf(next) : this.childNodes.length, 0, node);
    node.parentNode = this;
    return node;
  }

  removeChild(node) {
    this.childNodes.splice(this.childNodes.indexOf(node), 1);
    node.parentNode = null;
    return node;
  }

  // El navegador tampoco enfoca lo que está oculto
  focus() { if (isShown(this)) document.activeElement = this; }

  // Medidas: solo las tiene la lista de mensajes, que como la del navegador no pasa de su contenido
  get offsetWidth() { return 300; }

  get offsetHeight() { return listHeight; }

  get clientHeight() { return listHeight; }

  get scrollHeight() { return this.childNodes.length * ROW; }

  get scrollTop() { return this.position; }

  set scrollTop(value) { this.position = Math.max(0, Math.min(value, this.scrollHeight - listHeight)); }

  scrollIntoView() { this.parentNode.scrollTop = this.parentNode.scrollHeight; }

  getBoundingClientRect() {
    const list = this.parentNode;
    return { top: this.attributes.role === 'log' ? 0 : list.childNodes.indexOf(this) * ROW - list.scrollTop };
  }
}
const isShown = (node) => !node || (!node.attributes.class?.split(' ').includes('invisible') && isShown(node.parentNode));

const ignore = () => {};
let onClick; // los de React, que escucha en la raíz
let onResize; // lo que hace el observador cuando la lista cambia de tamaño
let socket;
Object.assign(globalThis, {
  window: globalThis,
  document: {
    nodeType: 9,
    addEventListener: ignore,
    removeEventListener: ignore,
    createElement: (name) => new FakeElement(name),
    createElementNS: (namespace, name) => new FakeElement(name),
    createTextNode: (text) => ({ nodeType: 3, nodeValue: text, parentNode: null }),
  },
  HTMLIFrameElement: class {},
  IS_REACT_ACT_ENVIRONMENT: true,
  localStorage: { getItem: () => 'token' },
  ResizeObserver: class {
    constructor(callback) { onResize = callback; }

    observe() {}

    disconnect() {}
  },
  WebSocket: class {
    constructor() { socket = this; }

    close() {}
  },
});

// --- El servidor -------------------------------------------------------------------
const PAGE = 4; // los mensajes que da de una vez
let messageCount; // la orden tiene los mensajes 1, 2, 3... Los impares son del cliente
let reader; // lo que contesta GET agreements/
let reading; // lo que contesta POST agreements/
let olderFails; // si falla la petición de mensajes anteriores
let received; // «MÉTODO ruta» de cada petición, y desde qué mensaje se pidió
let held; // respuestas retenidas, por método y ruta

const AGREEMENTS = '/orders/101/agreements/';
const MESSAGES = '/orders/101/messages/';
const failsWith = (status, headers) => ({ failure: { status, headers } });
const messageOf = (id) => ({
  id, sender: id % 2 ? 10 : 20, sender_name: id % 2 ? 'Ana' : 'Luis', content: `mensaje ${id}`, timestamp: '2026-11-10T15:00:00Z',
});

const olderThan = (before) => {
  const older = Array.from({ length: messageCount }, (_, index) => messageOf(index + 1)).filter(({ id }) => id < before);
  const page = older.slice(-PAGE);
  const more = older.length > page.length;
  return { messages: page, has_more: more, next_before: more ? page[0].id : null };
};
const answers = (method) => async (path, { params } = {}) => {
  received.push([method, path, params?.before].filter(Boolean).join(' '));
  await held.get(`${method} ${path}`);
  let data;
  if (path === MESSAGES) data = params && olderFails ? failsWith(503) : olderThan(params?.before ?? Infinity);
  else data = method === 'GET' ? reader : reading;
  if (data.failure) throw Object.assign(new Error('falló'), { response: data.failure });
  return { data };
};
globalThis.fakeApi = { get: answers('GET'), post: answers('POST') };
/** Retiene las respuestas de esa ruta hasta que se llame a lo que devuelve. */
const hold = (request) => {
  const { promise, resolve } = Promise.withResolvers();
  held.set(request, promise);
  return () => act(async () => { held.delete(request); resolve(); });
};
const readings = () => received.filter((request) => request === `POST ${AGREEMENTS}`).length;

const PRICE = { topic: 'price', status: 'agreed', value: { amounts: [90000], per: 'job' }, proposed_by: 'worker', messages: [2, 9] };
const DATE = { topic: 'date', status: 'proposed', value: { date: '2099-01-02' }, proposed_by: 'client', messages: [9] };
const NOTICE = 'Lo leyó un programa y puede equivocarse: comprueba cada dato en su mensaje.';
const readingWith = (changes) => ({
  anything_agreed: true, message: '', source: 'rules', items: [PRICE, DATE], pending: ['date', 'time', 'materials'], unclear: [],
  messages_read: 10, messages_total: 10, notice: NOTICE, ...changes,
});
const NOTHING = { anything_agreed: false, message: 'No encuentro ningún acuerdo.', items: [], pending: ['price', 'date', 'time', 'materials'] };

// --- La ventana ----------------------------------------------------------------------
const translation = (language) => JSON.parse(readFileSync(new URL(`../../i18n/locales/${language}.json`, import.meta.url), 'utf8'));
const i18n = i18next.createInstance();
await i18n.use(initReactI18next).init({
  resources: { es: { translation: translation('es') }, en: { translation: translation('en') } },
  interpolation: { escapeValue: false },
});
globalThis.fakeI18n = i18n;
const { default: FloatingChat } = await import('./FloatingChat.jsx');
const { ChatContext } = await import('../../context/ChatContext.jsx');

let page;
let root;
const openChat = async () => {
  page = new FakeElement('div');
  page.addEventListener = (type, listener) => { if (type === 'click') onClick.push(listener); };
  document.activeElement = null;
  root = createRoot(page);
  const chat = createElement(FloatingChat, { orderId: 101, orderStatus: 'ACCEPTED', currentUser: { id: 10 }, onClose: ignore });
  await act(async () => {
    root.render(createElement(MemoryRouter, null, createElement(ChatContext.Provider, { value: { refreshUnread: ignore } }, chat)));
  });
  await act(async () => { socket.onopen(); });
};

// Un elemento no se le da a assert.equal: si falla, escribiría en el mensaje el documento entero y no acabaría nunca
const shown = (node = page) => (node.nodeType === 1 && isShown(node) ? [node, ...node.childNodes.flatMap(shown)] : []);
/** Lo que se lee en pantalla: un texto por cada elemento que tiene alguno propio */
const texts = (node) => shown(node).filter(({ childNodes }) => childNodes.some(({ nodeType }) => nodeType === 3)).map((element) => element.textContent);
const button = (name) => shown().find((node) => (
  node.nodeName === 'BUTTON' && (node.attributes['aria-label'] ?? node.textContent).includes(name)
));
const press = (name) => act(async () => {
  const target = button(name);
  assert.ok(target, `falta el botón «${name}»`);
  target.focus();
  for (const listener of onClick) listener({ type: 'click', target, button: 0 });
});
/** Los textos de un grupo de la lectura, sin su título. undefined si no está */
const group = (title) => {
  const heading = shown().find((node) => node.nodeName === 'H4' && node.textContent === title);
  return heading && texts(heading.parentNode).slice(1);
};
const list = () => shown().find((node) => node.attributes.role === 'log');
/** Los mensajes señalados, como los dice el lector de pantalla */
const marked = () => list().childNodes.map((node) => node.attributes['aria-label']).filter(Boolean);
const focused = () => (isShown(document.activeElement) ? document.activeElement : null);
const receive = (id) => act(async () => { socket.onmessage({ data: JSON.stringify({ type: 'chat_message', ...messageOf(id) }) }); });

const ASK = '¿Qué acordamos?';
const BACK_TO_MESSAGES = 'Volver a los mensajes';
const BACK_TO_READING = 'Volver al resumen';
const { error } = console;
beforeEach(async () => {
  listHeight = 300;
  messageCount = 10;
  reader = { uses_model: false };
  reading = readingWith();
  olderFails = false;
  received = [];
  held = new Map();
  onClick = [];
  globalThis.toasts = [];
  console.error = ignore; // el chat apunta en la consola los fallos que aquí se provocan
  await i18n.changeLanguage('es');
});
afterEach(async () => {
  await act(async () => { root.unmount(); });
  console.error = error;
});

test('si el backend no tiene la ruta, el botón no sale y el chat sigue igual', async () => {
  reader = failsWith(404);
  await openChat();

  assert.ok(!button(ASK));
  assert.ok(texts().includes('mensaje 10'));
});

test('en un chat sin mensajes no hay nada que leer', async () => {
  messageCount = 0;
  await openChat();
  assert.ok(!button(ASK));

  await receive(1);
  assert.ok(button(ASK));
});

test('el chat solo se lee cuando la persona lo pide, y una vez', async () => {
  await openChat();
  await receive(11);
  assert.equal(readings(), 0);

  await press(ASK);
  assert.equal(readings(), 1);

  await press(BACK_TO_MESSAGES);
  await press(BACK_TO_READING);
  assert.equal(readings(), 1);
});

test('mientras se lee, lo dice, y volver a entrar no lo pide otra vez', async () => {
  await openChat();
  const release = hold(`POST ${AGREEMENTS}`);
  await press(ASK);
  assert.ok(texts().includes('Leyendo el chat...'));

  await press(BACK_TO_MESSAGES);
  await press(ASK);
  await release();

  assert.equal(readings(), 1);
  assert.ok(group('Acordado'));
});

test('si lee un modelo, avisa de que el texto sale antes de pedirlo', async () => {
  reader = { uses_model: true };
  await openChat();

  await press(ASK);
  assert.match(texts().join('\n'), /el texto de este chat sale hacia un servicio de inteligencia artificial\. Antes tapamos/);
  assert.equal(readings(), 0);

  const release = hold(`POST ${AGREEMENTS}`);
  await press('Leer el chat');
  assert.equal(readings(), 1);
  assert.ok(texts().includes('Leyendo el chat... Puede tardar medio minuto.'));
  assert.equal(focused().textContent, ASK); // el botón ya no está: el foco pasa al título

  await release();
  assert.ok(group('Acordado'));
});

test('el aviso sale también si el modelo se encendió con el chat ya abierto', async () => {
  await openChat();
  reader = { uses_model: true };

  await press(ASK);

  assert.ok(button('Leer el chat'));
  assert.equal(readings(), 0);
});

test('lo acordado y lo propuesto van cada uno en su grupo, y de lo propuesto se dice quién', async () => {
  await openChat();
  await press(ASK);

  assert.deepEqual(group('Acordado'), ['Precio', '$90.000 por todo el trabajo', 'Ver los 2 mensajes']);
  assert.deepEqual(group('Propuesto, todavía sin aceptar'), ['Día', 'viernes, 2 de enero de 2099', 'Lo propuso el cliente', 'Ver el mensaje']);
  assert.deepEqual(group('Queda por decidir'), ['día, hora y materiales']);
  assert.equal(group('No quedó claro'), undefined);
});

test('un tema con acuerdo y con una propuesta posterior sale en los dos grupos', async () => {
  const later = { ...PRICE, status: 'proposed', value: { amounts: [110000], per: 'job' }, messages: [10] };
  reading = readingWith({ items: [PRICE, later], pending: [] });
  await openChat();
  await press(ASK);

  assert.deepEqual(group('Acordado').slice(0, 2), ['Precio', '$90.000 por todo el trabajo']);
  assert.deepEqual(group('Propuesto, todavía sin aceptar').slice(0, 3), ['Precio', '$110.000 por todo el trabajo', 'Lo propuso el trabajador']);
  assert.equal(group('Queda por decidir'), undefined);
});

test('si no se acordó nada, lo dice, con lo que queda por decidir', async () => {
  reading = readingWith(NOTHING);
  await openChat();
  await press(ASK);

  assert.ok(texts().includes(NOTHING.message));
  assert.equal(group('Acordado'), undefined);
  assert.equal(group('Propuesto, todavía sin aceptar'), undefined);
  assert.deepEqual(group('Queda por decidir'), ['precio, día, hora y materiales']);
});

test('de lo que no quedó claro manda a sus mensajes, sin dar un valor', async () => {
  reading = readingWith({ unclear: [{ topic: 'time', messages: [8, 9] }, { topic: 'materials', messages: [] }] });
  await openChat();
  await press(ASK);

  assert.deepEqual(group('No quedó claro').slice(1), ['Hora', 'Ver los 2 mensajes', 'Materiales', 'Búscalo en la conversación.']);
  assert.ok(!button('Materiales'));

  await press('Hora');
  assert.deepEqual(marked(), ['Hora, 1 de 2: mensaje 8', 'Hora, 2 de 2: mensaje 9']);
});

test('siempre dice quién lo leyó y que puede equivocarse', async () => {
  for (const changes of [{}, NOTHING, { source: 'model' }]) {
    reading = readingWith(changes);
    await openChat();
    await press(ASK);
    assert.ok(texts().includes(NOTICE));
    await act(async () => { root.unmount(); });
  }
});

test('si no se leyeron todos los mensajes, dice cuántos', async () => {
  const partial = 'Se leyeron los 200 mensajes más recientes, de 340.';
  await openChat();
  await press(ASK);
  assert.ok(!texts().join('\n').includes('Se leyeron'));
  await act(async () => { root.unmount(); });

  reading = readingWith({ messages_read: 200, messages_total: 340 });
  await openChat();
  await press(ASK);
  assert.ok(texts().includes(partial));
});

test('un 429 dice cuánto esperar, y se puede volver a pedir', async () => {
  await openChat();
  reading = failsWith(429, { 'retry-after': '42' });
  await press(ASK);
  assert.ok(texts().includes('Se pidió demasiadas veces seguidas. Espera 1 minuto y vuelve a intentarlo.'));

  // Volviendo a entrar, o desde el propio aviso
  await press(BACK_TO_MESSAGES);
  await press(ASK);
  assert.equal(readings(), 2);

  reading = readingWith();
  await press('Reintentar');
  assert.equal(readings(), 3);
  assert.ok(group('Acordado'));
});

test('un 403 dice quién puede pedirlo y no ofrece repetirlo', async () => {
  reading = failsWith(403);
  await openChat();
  await press(ASK);

  assert.ok(texts().includes('Solo el cliente y el trabajador de esta orden pueden pedirlo.'));
  assert.ok(!button('Reintentar'));
});

test('pulsar un dato lleva a su mensaje, lo señala y le da el foco', async () => {
  reading = readingWith({ items: [{ ...PRICE, messages: [7, 9] }] });
  await openChat();
  await press(ASK);
  await press('Precio');

  assert.ok(!button('Precio')); // el resumen se quita de delante
  assert.deepEqual(marked(), ['Precio, 1 de 2: mensaje 7', 'Precio, 2 de 2: mensaje 9']);
  assert.ok(texts().includes('Precio, 1 de 2'));
  assert.equal(focused().attributes['aria-label'], 'Precio, 1 de 2: mensaje 7');
  assert.equal(focused().getBoundingClientRect().top, 32);

  await press('Siguiente');
  assert.equal(focused().attributes['aria-label'], 'Precio, 2 de 2: mensaje 9');
  await press('Siguiente');
  assert.equal(focused().attributes['aria-label'], 'Precio, 1 de 2: mensaje 7');
});

test('si el mensaje es de una página anterior, la carga y llega a él', async () => {
  await openChat();
  await press(ASK);
  received = [];
  await press('Precio');

  assert.deepEqual(received, [`GET ${MESSAGES} 7`, `GET ${MESSAGES} 3`]);
  assert.equal(focused().attributes['aria-label'], 'Precio, 1 de 2: mensaje 2');
  assert.equal(focused().getBoundingClientRect().top, 32);
});

test('si la lista encoge, sigue en el mensaje', async () => {
  reading = readingWith({ items: [{ ...PRICE, messages: [7, 9] }] });
  await openChat();
  const message = list().childNodes.find((node) => node.textContent.includes('mensaje 7'));
  // El navegador avisa en cuanto pinta el salto, sin esperar a los efectos que React deja para después
  message.focus = () => {
    listHeight = 250;
    onResize();
  };
  await press(ASK);
  await press('Precio');
  assert.equal(message.getBoundingClientRect().top, 32);

  // Y más tarde, con un aviso o al girar el teléfono
  listHeight = 200;
  onResize();
  assert.equal(message.getBoundingClientRect().top, 32);
});

test('si no se pueden cargar sus mensajes, avisa y sigue en el resumen', async () => {
  olderFails = true;
  await openChat();
  await press(ASK);
  await press('Precio');

  assert.deepEqual(toasts, [i18n.t('chat.errorLoadingOlder')]);
  assert.ok(button('Precio'));
});

test('volver, o pulsar otro dato, cancela el salto que se estaba cargando', async () => {
  await openChat();
  await press(ASK);
  let release = hold(`GET ${MESSAGES}`);
  await press('Precio');
  await press(BACK_TO_MESSAGES);
  await release();
  assert.deepEqual(marked(), []);

  messageCount = 20;
  await act(async () => { root.unmount(); });
  reading = readingWith({ items: [PRICE, { ...DATE, messages: [10] }] });
  await openChat();
  await press(ASK);
  received = [];
  release = hold(`GET ${MESSAGES}`);
  await press('Precio');
  await press('Día');
  await release();
  assert.deepEqual(marked(), ['Día: mensaje 10']);
  // Lo que se siguió cargando para el primero no mueve la lista, y cada página se pidió una vez
  assert.equal(focused().getBoundingClientRect().top, 32);
  assert.deepEqual(received, [17, 13, 9, 5].map((before) => `GET ${MESSAGES} ${before}`));
});

test('al volver al resumen, el foco está en el dato que se pulsó', async () => {
  await openChat();
  await press(ASK);
  assert.equal(focused().textContent, ASK);

  await press('Día');
  assert.ok(!button('Siguiente')); // solo tiene un mensaje
  await press(BACK_TO_READING);

  assert.ok(focused() === button('Día'));
});

test('al minimizar deja de señalar, y al volver el chat está en lo último', async () => {
  reading = readingWith({ items: [{ ...PRICE, messages: [7, 9] }] });
  await openChat();
  await press(ASK);
  await press('Precio');

  await press('Minimizar');
  await press('Mensajes');

  assert.deepEqual(marked(), []);
  assert.equal(list().scrollTop, list().scrollHeight - listHeight);
});

test('si llegan mensajes después, lo dice y se puede leer otra vez', async () => {
  const outdated = 'Hay mensajes nuevos desde que pediste esta lectura.';
  await openChat();
  const release = hold(`POST ${AGREEMENTS}`);
  await press(ASK);
  await receive(11);
  await release();
  assert.ok(texts().includes(outdated));

  await press('Leer otra vez');
  assert.equal(readings(), 2);
  assert.ok(!texts().includes(outdated));
});

test('lo que se estaba escribiendo y el sitio de la lista siguen ahí al volver', async () => {
  await openChat();
  const input = shown().find((node) => node.nodeName === 'INPUT');
  const messages = list();
  await press(ASK);
  assert.ok(!shown().includes(input));

  await press(BACK_TO_MESSAGES);
  assert.ok(shown().includes(input));
  assert.ok(list() === messages);
});

test('en inglés, lo que el servidor dice en español sale traducido', async () => {
  await i18n.changeLanguage('en');
  reading = readingWith(NOTHING);
  await openChat();
  await press('What did we agree on?');

  const read = texts().join('\n');
  assert.match(read, /We found no agreement in the messages that were read\./);
  assert.match(read, /It was read by a program that looks for known phrases, and it can be wrong/);
  assert.ok(!read.includes(NOTHING.message) && !read.includes(NOTICE));
});
