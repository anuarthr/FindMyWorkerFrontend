// Pruebas de useWebSocketChat con el corredor de Node (npm test), sin navegador ni
// servidor: el hook y React son los de verdad; el WebSocket y el reloj, falsos.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { afterEach, beforeEach, mock, test } from 'node:test';

import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

// Los imports de la app van sin extensión y la configuración usa import.meta.env: eso
// solo lo resuelve Vite. Aquí se añade el .js y la configuración es de mentira.
registerHooks({
  resolve: (specifier, context, nextResolve) => {
    if (specifier === '../config/constants') {
      return { url: 'data:text/javascript,export const API_CONFIG = { WS_URL: "ws://chat.test" }', shortCircuit: true };
    }
    const fromApp = /^\.\.?\//.test(specifier) && !context.parentURL.includes('/node_modules/');
    return nextResolve(fromApp && !/\.\w+$/.test(specifier) ? `${specifier}.js` : specifier, context);
  },
});

const { useWebSocketChat } = await import('./useWebSocketChat.js');

// El componente de prueba no pinta nada: a React le basta con un contenedor que no haga nada.
const ignore = () => {};
const fakeDocument = { nodeType: 9, addEventListener: ignore, removeEventListener: ignore };
const createContainer = () => ({
  nodeType: 1, nodeName: 'DIV', tagName: 'DIV', ownerDocument: fakeDocument, addEventListener: ignore, removeEventListener: ignore,
});
globalThis.window = globalThis;
globalThis.HTMLIFrameElement = class {};
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const RETRY_MS = 3000;
const CLOSED = 3;
const LOST = 1006; // lo que ve el navegador si no conecta: servidor caído, sin red o un 403

/** Las conexiones que abre el hook, en orden. La prueba decide cómo acaba cada una. */
let sockets = [];
class FakeWebSocket {
  static OPEN = 1;

  constructor(url) {
    this.url = url;
    this.readyState = 0;
    sockets.push(this);
  }

  close() { this.readyState = CLOSED; }

  send() { throw new Error('se cortó al enviar'); }
}
globalThis.WebSocket = FakeWebSocket;

const last = () => sockets.at(-1);
const waits = (ms) => act(() => mock.timers.tick(ms));
const connects = () => act(() => { last().readyState = FakeWebSocket.OPEN; last().onopen(); });
/** Se cierra con ese código. Si se perdió la conexión, el navegador avisa antes con un error. */
const closes = (code) => act(() => {
  last().readyState = CLOSED;
  if (code === LOST) last().onerror();
  last().onclose({ code });
});
/** Fallan `times` intentos seguidos, cada uno con su espera detrás, o hasta que el hook deje de intentarlo. */
const fails = async (times) => {
  for (let i = 0; i < times && last().readyState !== CLOSED; i += 1) {
    await closes(LOST);
    await waits(RETRY_MS);
  }
};

let root;
/** Monta el hook y devuelve lo que ve la pantalla en cada momento. */
const openChat = async (token = 'token-1') => {
  const chat = {};
  const Chat = ({ value }) => {
    Object.assign(chat, useWebSocketChat(101, value));
    return null;
  };
  root = createRoot(createContainer());
  await act(() => root.render(createElement(Chat, { value: token })));
  chat.useToken = (value) => act(() => root.render(createElement(Chat, { value })));
  return chat;
};
const status = ({ isConnected, isReconnecting, error }) => ({ isConnected, isReconnecting, error });

beforeEach(() => {
  sockets = [];
  mock.timers.enable({ apis: ['setTimeout'] });
});

afterEach(async () => {
  try {
    await act(() => root.unmount());
  } finally {
    mock.timers.reset();
  }
});

test('con el servidor caído hace cinco reintentos y se rinde con un aviso', async () => {
  const chat = await openChat();

  await fails(1);
  assert.equal(sockets.length, 2);
  assert.deepEqual(status(chat), { isConnected: false, isReconnecting: true, error: 'chat.connectionError' });

  await fails(20);
  assert.equal(sockets.length, 6); // la primera conexión y cinco reintentos
  assert.deepEqual(status(chat), { isConnected: false, isReconnecting: false, error: 'chat.connectionFailed' });
});

test('al conectar vuelve a tener los cinco reintentos', async () => {
  const chat = await openChat();

  await fails(5);
  assert.equal(sockets.length, 6);
  await connects(); // en el último que le quedaba
  assert.deepEqual(status(chat), { isConnected: true, isReconnecting: false, error: null });

  await fails(20);
  assert.equal(sockets.length, 11);
  assert.deepEqual(status(chat), { isConnected: false, isReconnecting: false, error: 'chat.connectionFailed' });
});

test('un token renovado abre otra racha después de rendirse', async () => {
  const chat = await openChat('caducado');
  await fails(20);
  assert.equal(sockets.length, 6);

  await chat.useToken('renovado');
  assert.equal(sockets.length, 7);
  assert.match(last().url, /\/ws\/chat\/101\/\?token=renovado$/);
  await connects();
  assert.deepEqual(status(chat), { isConnected: true, isReconnecting: false, error: null });
});

test('los cierres definitivos del backend no se reintentan', async () => {
  for (const code of [1000, 4001, 4003, 4004, 4005]) {
    sockets = [];
    const chat = await openChat();
    await connects();
    await closes(code);
    await waits(RETRY_MS * 5);
    assert.equal(sockets.length, 1, `código ${code}`);
    assert.equal(chat.isReconnecting, false, `código ${code}`);
    await act(() => root.unmount());
  }
});

test('al cerrar el chat no queda ningún reintento pendiente', async () => {
  const chat = await openChat();
  await closes(LOST);
  assert.equal(chat.isReconnecting, true);

  await act(() => root.unmount());
  await waits(RETRY_MS * 5);
  assert.equal(sockets.length, 1);
});

test('cada error del chat tiene texto en los dos idiomas', async () => {
  const chat = await openChat();
  const errors = [];
  await fails(1);
  errors.push(chat.error);
  await fails(20);
  errors.push(chat.error);
  await chat.useToken('otro');
  await connects();
  await act(() => { chat.sendMessage('hola'); });
  errors.push(chat.error);
  for (const code of [4001, 4003, 4004, 4005]) {
    await chat.useToken(`para el ${code}`);
    await connects();
    await closes(code);
    errors.push(chat.error);
  }
  assert.equal(new Set(errors).size, 7);

  for (const language of ['es', 'en']) {
    const texts = JSON.parse(readFileSync(new URL(`../i18n/locales/${language}.json`, import.meta.url), 'utf8'));
    for (const error of errors) {
      const text = error.split('.').reduce((node, key) => node?.[key], texts);
      assert.equal(typeof text, 'string', `«${error}» no está en ${language}.json`);
    }
  }
});
