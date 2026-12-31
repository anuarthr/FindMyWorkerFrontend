// Pruebas de la sesión con el corredor de Node (npm test), sin navegador ni backend.
// AuthProvider, ChatProvider, el cliente de axios y React son los de verdad; el servidor es
// de mentira y puede retener una respuesta, para que llegue cuando ya entró otra cuenta.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { afterEach, beforeEach, test } from 'node:test';

import axios, { AxiosError } from 'axios';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { transformWithEsbuild } from 'vite';

// --- Lo que en la web resuelve Vite: imports sin extensión, JSX e import.meta.env ---
const FAKES = {
  '../config/constants': `
    export const API_CONFIG = { BACKEND_ORIGIN: 'http://api.test', BASE_URL: 'http://api.test/api/', TIMEOUT: 1000 };
    export const STORAGE_KEYS = { ACCESS_TOKEN: 'access_token', REFRESH_TOKEN: 'refresh_token' };`,
  '../i18n': 'export default { language: "es", t: (key) => key };',
  'react-hot-toast': 'export default { loading: () => "aviso", dismiss: () => {} };',
};
const components = new Map();
for (const name of ['AuthContext', 'AuthProvider', 'ChatContext', 'ChatProvider']) {
  const url = new URL(`./${name}.jsx`, import.meta.url);
  const { code } = await transformWithEsbuild(readFileSync(url, 'utf8'), `${name}.jsx`, { jsx: 'automatic' });
  components.set(url.href, code);
}
registerHooks({
  resolve: (specifier, context, nextResolve) => {
    if (FAKES[specifier]) return { url: `data:text/javascript,${encodeURIComponent(FAKES[specifier])}`, shortCircuit: true };
    const fromApp = specifier.startsWith('.') && !context.parentURL.includes('/node_modules/') && !/\.\w+$/.test(specifier);
    if (!fromApp) return nextResolve(specifier, context);
    const file = ['.js', '.jsx'].map((ext) => new URL(specifier + ext, context.parentURL)).find((url) => existsSync(url));
    return nextResolve(file.href, context);
  },
  load: (url, context, nextLoad) => (
    components.has(url) ? { format: 'module', source: components.get(url), shortCircuit: true } : nextLoad(url, context)
  ),
});

// --- El servidor -------------------------------------------------------------------
const ACCOUNTS = { ana: { id: 10, first_name: 'Ana' }, carla: { id: 11, first_name: 'Carla' } };
const UNREAD = { ana: 3, carla: 0 };
let received; // «cuenta MÉTODO ruta» de cada petición
let validRefresh; // refresh tokens que el servidor da por buenos
let expired; // access tokens que ya no acepta
let held; // respuestas retenidas, por ruta
let unreachable; // rutas cuya próxima petición se corta sin respuesta
let tooMany; // cabeceras del 429 que recibe quien entra, si ya hubo demasiados intentos
let wake; // lo que tarda en contestar GET /api/health/
let down; // GET /api/health/ no contesta bien
let serial = 0;

const encode = (payload) => `${Buffer.from(JSON.stringify(payload)).toString('base64url')}.x`;
const payloadOf = (token) => JSON.parse(Buffer.from(token.split('.')[1], 'base64url'));
const accountOf = (access) => payloadOf(access).account;
const isOver = (token) => payloadOf(token).exp < Date.now() / 1000;

/** Como el servidor: el token de acceso vale una hora y el de renovación, un día. */
const issue = (account, hoursAgo = 0) => {
  serial += 1;
  const since = Date.now() / 1000 - hoursAgo * 3600;
  const tokens = {
    access: `x.${encode({ account, user_id: ACCOUNTS[account].id, serial, exp: since + 3600 })}`,
    refresh: `${account}-${serial}.${encode({ exp: since + 24 * 3600 })}`,
  };
  validRefresh.add(tokens.refresh);
  return tokens;
};

const answer = (path, body, access) => {
  const account = access && accountOf(access);
  if (path === 'auth/login/') {
    if (tooMany) return [429, { detail: 'Request was throttled.' }, tooMany];
    const who = body.email.split('@')[0];
    return ACCOUNTS[who] ? [200, issue(who)] : [401, { detail: 'Credenciales inválidas' }];
  }
  // Rotar un refresh token o cerrar la sesión lo deja sin valor
  if (path === 'auth/refresh/') return validRefresh.delete(body.refresh) ? [200, issue(body.refresh.split('-')[0])] : [401, {}];
  if (path === 'auth/logout/') return validRefresh.delete(body.refresh) ? [200, {}] : [401, {}];
  if (!account || expired.has(access) || isOver(access)) return [401, {}];
  if (path === '/orders/chat/unread/') {
    return [200, { total: UNREAD[account], orders: UNREAD[account] ? [{ order_id: 101, unread_count: UNREAD[account] }] : [] }];
  }
  return [200, { ...ACCOUNTS[account], ...body }];
};

axios.defaults.adapter = async (config) => {
  const access = config.headers.Authorization?.replace('Bearer ', '');
  const body = config.data && JSON.parse(config.data);
  received.push(`${access ? accountOf(access) : 'nadie'} ${config.method.toUpperCase()} ${config.url}`);
  if (unreachable.delete(config.url)) throw new AxiosError('Network Error', AxiosError.ERR_NETWORK, config, {});
  const [status, data, headers = {}] = answer(config.url, body, access);
  const wait = held.get(config.url);
  held.delete(config.url);
  await wait;
  const response = { status, data, headers, config, request: {} };
  if (status >= 400) throw new AxiosError(`Error ${status}`, AxiosError.ERR_BAD_REQUEST, config, {}, response);
  return response;
};
/** Retiene la próxima respuesta de esa ruta hasta que se llame a lo que devuelve. */
const hold = (path) => {
  const { promise, resolve } = Promise.withResolvers();
  held.set(path, promise);
  return () => act(async () => { resolve(); });
};

// --- La app --------------------------------------------------------------------------
const { default: api, wakeBackend } = await import('../api/axios.js');
// Otra pestaña: el mismo cliente, cargado aparte, con el almacenamiento y los turnos en común
const { default: otherTab } = await import(new URL('../api/axios.js?otra', import.meta.url).href);
const { AuthProvider } = await import('./AuthProvider.jsx');
const { ChatProvider } = await import('./ChatProvider.jsx');
const { useAuth } = await import('./AuthContext.jsx');
const { useChat } = await import('./ChatContext.jsx');

const ignore = () => {};
const events = { addEventListener: ignore, removeEventListener: ignore };
const stored = new Map();
const listeners = new Map(); // de window
let reloads;
Object.assign(globalThis, {
  window: globalThis,
  addEventListener: (type, listener) => listeners.set(type, listener),
  removeEventListener: (type) => listeners.delete(type),
  document: { hidden: false, ...events },
  location: { reload: () => { reloads += 1; } },
  localStorage: {
    getItem: (key) => stored.get(key) ?? null,
    setItem: (key, value) => stored.set(key, value),
    removeItem: (key) => stored.delete(key),
  },
  HTMLIFrameElement: class {},
  IS_REACT_ACT_ENVIRONMENT: true,
  fetch: async () => { await wake; return { ok: !down }; }, // GET /api/health/
});

let auth;
let chat;
const Screen = () => {
  auth = useAuth();
  chat = useChat();
  return null;
};

let root;
const save = ({ access, refresh }) => {
  stored.set('access_token', access);
  stored.set('refresh_token', refresh);
};
/**
 * Abre la web, sin sesión o con una guardada de hace `hoursAgo` horas, que el servidor puede
 * no querer ya. Devuelve lo que se pidió al abrirla.
 */
const openApp = async ({ as, hoursAgo, revoked } = {}) => {
  if (as) save(issue(as, hoursAgo));
  if (revoked) {
    expireAccess();
    validRefresh.clear();
  }
  Object.assign(location, { pathname: '/dashboard', href: '' });
  root = createRoot({ nodeType: 1, nodeName: 'DIV', tagName: 'DIV', ownerDocument: { nodeType: 9, ...events }, ...events });
  await act(async () => {
    root.render(createElement(AuthProvider, null, createElement(ChatProvider, null, createElement(Screen))));
  });
  return received.splice(0);
};
/** Entra desde /login; si sale bien, la app pasa al panel. */
const enter = async (who) => {
  let result;
  location.pathname = '/login';
  await act(async () => { result = await auth.login(`${who}@prueba.test`, 'clave'); });
  if (result.success) location.pathname = '/dashboard';
  return result;
};
/** Pide algo como lo haría una pantalla y no espera a que termine. */
const ask = (request) => act(async () => { request().catch(ignore); });
const expireAccess = () => expired.add(stored.get('access_token'));
const times = (request) => received.filter((r) => r === request).length;
const nextTurn = () => new Promise((resolve) => { setImmediate(resolve); });

/** Lo que hay en pantalla y en el navegador es de Carla, y en el servidor solo vale su sesión. */
const assertOnlyCarla = () => {
  assert.equal(auth.user.first_name, 'Carla');
  assert.equal(auth.isAuthenticated, true);
  assert.equal(chat.unread.total, UNREAD.carla);
  assert.equal(accountOf(stored.get('access_token')), 'carla');
  assert.deepEqual([...validRefresh], [stored.get('refresh_token')]);
  assert.equal(location.href, ''); // y nadie la ha mandado a /login
};

/** Se ve la página que se abrió, sin sesión y sin restos de la que había. */
const assertVisitor = () => {
  assert.deepEqual([auth.loading, auth.isAuthenticated, auth.user], [false, false, null]);
  assert.deepEqual([...stored], []);
  assert.equal(location.href, '');
};

const { error, warn } = console;
beforeEach(() => {
  received = [];
  validRefresh = new Set();
  expired = new Set();
  held = new Map();
  unreachable = new Set();
  tooMany = undefined;
  wake = undefined;
  down = false;
  reloads = 0;
  stored.clear();
  console.error = ignore; // la app apunta en la consola los fallos que aquí se provocan
  console.warn = ignore;
});
afterEach(async () => {
  await act(async () => { root.unmount(); });
  Object.assign(console, { error, warn });
});

// Va la primera: en las demás el servidor ya contestó
test('con el servidor dormido la app ya se ve, y la sesión guardada se abre cuando contesta', async () => {
  const awake = Promise.withResolvers();
  wake = awake.promise;
  await openApp({ as: 'ana' });

  assert.equal(auth.loading, true);
  assert.equal(auth.user, null);
  assert.deepEqual(received, []);

  await act(async () => { awake.resolve(); });

  assert.equal(auth.loading, false);
  assert.equal(auth.user.first_name, 'Ana');
});

/** Abre la web con la sesión de Ana guardada y un servidor que no contesta en todo el plazo. */
let later = 0;
const openAfterDeadline = async (t) => {
  later += 60 * 60 * 1000; // una hora después de la última respuesta ya no se da por despierto
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.now() + later });
  down = true;
  await openApp({ as: 'ana' });
  for (let waited = 0; waited <= 180000; waited += 2000) {
    await act(async () => { t.mock.timers.tick(2000); });
  }
  assert.equal(auth.loading, true);
  assert.deepEqual(received, []);
  down = false;
};

test('si el servidor contesta pasado el plazo, la sesión guardada se abre igual', async (t) => {
  await openAfterDeadline(t);

  await act(async () => { await wakeBackend(); }); // lo que hace la siguiente pantalla que lo espera

  assert.equal(auth.loading, false);
  assert.equal(auth.user.first_name, 'Ana');
});

test('pasado el plazo se puede entrar con otra cuenta', async (t) => {
  await openAfterDeadline(t);

  assert.deepEqual(await enter('carla'), { success: true });

  assert.equal(auth.loading, false);
  assertOnlyCarla();
});

test('pasada la hora del token de acceso, la sesión se abre renovándolo', async () => {
  await openApp({ as: 'ana', hoursAgo: 2 });

  assert.deepEqual([auth.loading, auth.user.first_name, chat.unread.total], [false, 'Ana', 3]);
  assert.deepEqual([...validRefresh], [stored.get('refresh_token')]);
  assert.equal(location.href, '');
});

test('pasado el día, la sesión se cierra sin preguntar por la cuenta', async () => {
  const requests = await openApp({ as: 'ana', hoursAgo: 25 });

  assertVisitor();
  assert.deepEqual(requests, ['nadie POST auth/logout/']);
});

for (const hoursAgo of [0, 2]) {
  test(`una sesión de hace ${hoursAgo} horas que el servidor ya no quiere deja ver la página como visitante`, async () => {
    await openApp({ as: 'ana', hoursAgo, revoked: true });

    assertVisitor();
  });
}

test('si la renovación se corta al abrir, la app no se da por abierta', async () => {
  unreachable.add('auth/refresh/');
  await openApp({ as: 'ana', hoursAgo: 2 });

  assertVisitor();
});

test('dos pestañas que se abren a la vez gastan una sola renovación', async () => {
  const release = hold('auth/refresh/');
  await openApp({ as: 'ana', hoursAgo: 2 });
  const other = otherTab.get('users/me/');
  while (!times('ana GET users/me/')) await nextTurn();
  await nextTurn(); // ya sabe que el token caducó, y la primera sigue renovando
  await release();

  assert.equal((await other).data.first_name, 'Ana');
  assert.equal(auth.user.first_name, 'Ana');
  assert.equal(times('nadie POST auth/refresh/'), 0); // la única salió al abrir la primera
  assert.deepEqual([...validRefresh], [stored.get('refresh_token')]);
});

test('entrar con otra cuenta mientras se comprueba la guardada no deja la app esperando', async () => {
  const release = hold('users/me/');
  await openApp({ as: 'ana' });
  assert.equal(auth.loading, true);

  assert.deepEqual(await enter('carla'), { success: true });
  await release();

  assert.equal(auth.loading, false);
  assertOnlyCarla();
});

test('entrar con otra cuenta cierra la sesión que había y revoca su refresh token', async () => {
  await openApp({ as: 'ana' });
  assert.equal(chat.unread.total, 3);

  assert.deepEqual(await enter('carla'), { success: true });

  assertOnlyCarla();
  assert.equal(times('nadie POST auth/logout/'), 1);
});

test('un intento fallido no toca la sesión que había', async () => {
  await openApp({ as: 'ana' });
  const before = [...stored];

  assert.equal((await enter('nadie')).success, false);

  assert.equal(auth.user.first_name, 'Ana');
  assert.equal(chat.unread.total, 3);
  assert.deepEqual([...stored], before);
  // Ni se repite ni renueva el token: no es que la sesión de Ana haya vencido
  assert.deepEqual(received, ['ana POST auth/login/']);
});

test('con demasiados intentos, la pantalla recibe el motivo y los minutos de espera', async () => {
  await openApp();

  tooMany = { 'retry-after': '841' };
  assert.deepEqual(await enter('ana'), { success: false, error: 'THROTTLED', minutes: 15 });
  tooMany = {}; // el navegador no deja leer la cabecera
  assert.deepEqual(await enter('ana'), { success: false, error: 'THROTTLED', minutes: undefined });
});

test('entrar sin otra sesión pide el contador una sola vez y no revoca nada', async () => {
  await openApp();

  await enter('ana');

  assert.equal(chat.unread.total, 3);
  assert.deepEqual(received, ['nadie POST auth/login/', 'ana GET users/me/', 'ana GET /orders/chat/unread/']);
});

test('la renovación de la cuenta anterior que llega tarde no pisa los tokens de la nueva', async () => {
  await openApp({ as: 'ana' });
  expireAccess();
  const release = hold('auth/refresh/');
  await ask(chat.refreshUnread);

  await enter('carla');
  await release();

  assertOnlyCarla();
  assert.equal(times('ana GET /orders/chat/unread/'), 1); // la que dio 401; no se repite
});

test('si esa renovación falla, la cuenta nueva sigue dentro', async () => {
  await openApp({ as: 'ana' });
  expireAccess();
  validRefresh.clear();
  const release = hold('auth/refresh/');
  await ask(chat.refreshUnread);

  await enter('carla');
  await release();

  assertOnlyCarla();
});

test('el contador de la cuenta anterior que llega tarde se descarta', async () => {
  await openApp({ as: 'ana' });
  const release = hold('/orders/chat/unread/');
  await ask(chat.refreshUnread);

  await enter('carla');
  await release();

  assertOnlyCarla();
});

test('lo que guardaba la cuenta anterior no se repite con el token de la nueva', async () => {
  await openApp({ as: 'ana' });
  expireAccess();
  const release = hold('users/me/');
  await ask(() => api.patch('users/me/', { first_name: 'Ana María' }));

  await enter('carla');
  await release();

  assertOnlyCarla();
  assert.deepEqual(received.filter((r) => r.includes('PATCH')), ['ana PATCH users/me/']);
  assert.equal(times('nadie POST auth/refresh/'), 0); // ni se renueva el token de Carla
});

test('cerrar sesión con una renovación en camino no la vuelve a abrir', async () => {
  await openApp({ as: 'ana' });
  expireAccess();
  const release = hold('auth/refresh/');
  await ask(chat.refreshUnread);

  await act(async () => { auth.logout(); });
  await release();

  assert.equal(auth.isAuthenticated, false);
  assert.deepEqual([...stored], []);
  assert.deepEqual([...validRefresh], []);
  assert.equal(location.href, '');
});

test('lo que esperaba a que el backend despertara no sale si su sesión se cerró', async () => {
  await openApp({ as: 'ana' });
  const awake = Promise.withResolvers();
  wake = awake.promise;
  unreachable.add('/orders/chat/unread/');
  await ask(chat.refreshUnread);

  await act(async () => { auth.logout(); });
  await act(async () => { awake.resolve(); });

  assert.deepEqual(received, ['ana GET /orders/chat/unread/', 'nadie POST auth/logout/']);
});

test('si otra pestaña entró con otra cuenta antes de que esta sepa que su token caducó, no usa ni borra los suyos', async () => {
  await openApp({ as: 'ana' });
  expireAccess();
  const release = hold('/orders/chat/unread/');
  await ask(chat.refreshUnread);

  const carla = issue('carla');
  save(carla);
  await release();

  assert.deepEqual([...stored.values()], [carla.access, carla.refresh]);
  assert.ok(validRefresh.has(carla.refresh));
  assert.equal(times('carla GET /orders/chat/unread/'), 0);
  assert.equal(location.href, '/login');
});

test('la pestaña se recarga si en otra se cierra la sesión o entra otra cuenta, no si solo se renueva', async () => {
  await openApp({ as: 'ana' });
  const oldValue = stored.get('access_token');
  const change = (event) => listeners.get('storage')({ key: 'access_token', oldValue, ...event });
  const changeTo = (newValue) => change({ newValue });

  changeTo(issue('ana').access);
  change({ key: 'i18nextLng', newValue: 'en' });
  change({ oldValue: null, newValue: issue('carla').access }); // aquí no había sesión que seguir
  assert.equal(reloads, 0);

  changeTo(issue('carla').access);
  assert.equal(reloads, 1);
  changeTo(null);
  assert.equal(reloads, 2);
});

for (const renews of [true, false]) {
  test(`si otra pestaña entró con otra cuenta, la renovación de esta ${renews ? 'no pisa' : 'que falla no borra'} sus tokens`, async () => {
    await openApp({ as: 'ana' });
    expireAccess();
    if (!renews) validRefresh.clear();
    const release = hold('auth/refresh/');
    await ask(chat.refreshUnread);

    const carla = issue('carla');
    save(carla);
    await release();

    assert.deepEqual([...stored.values()], [carla.access, carla.refresh]);
    assert.deepEqual([...validRefresh], [carla.refresh]);
    assert.equal(location.href, '/login'); // esta pestaña deja de enseñar lo de Ana
  });
}
