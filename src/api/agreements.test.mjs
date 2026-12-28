// Pruebas de «¿qué acordamos?» con el corredor de Node (npm test), sin navegador ni backend.
// Como en knowledge.test.mjs, un cliente falso ocupa el lugar de axios.js.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { beforeEach, test } from 'node:test';

let sent;
let reply;
const answers = (method) => async (...request) => {
  sent.push([method, ...request]);
  return reply();
};
globalThis.fakeApi = { get: answers('get'), post: answers('post') };

registerHooks({
  resolve: (specifier, context, nextResolve) => {
    if (specifier === './axios') {
      return { url: 'data:text/javascript,export default globalThis.fakeApi', shortCircuit: true };
    }
    // Vite completa la extensión de los imports del proyecto; Node no
    const extension = specifier.startsWith('../') ? '.js' : '';
    return nextResolve(specifier + extension, context);
  },
});

const { getReader, readAgreements } = await import('./agreements.js');

const failsWith = (response) => () => {
  throw Object.assign(new Error('falló'), { response });
};

beforeEach(() => { sent = []; });

test('la lectura es un POST sin cuerpo, y preguntar quién lee es un GET', async () => {
  const data = { anything_agreed: true, items: [] };
  reply = () => ({ data });
  assert.deepEqual(await readAgreements(101), data);
  reply = () => ({ data: { uses_model: false } });
  await getReader(101);

  assert.deepEqual(sent, [['post', '/orders/101/agreements/'], ['get', '/orders/101/agreements/']]);
});

test('solo un «no» claro del backend evita el aviso de que lee un modelo', async () => {
  for (const [data, reader] of [
    [{ uses_model: false }, 'rules'],
    [{ uses_model: true }, 'model'],
    [{}, 'model'],
  ]) {
    reply = () => ({ data });
    assert.equal(await getReader(101), reader);
  }
});

test('cada fallo lleva el motivo con el que la pantalla elige el aviso, y el 429 los minutos', async () => {
  for (const [response, code, minutes] of [
    [{ status: 429, headers: { 'retry-after': '42' } }, 'throttled', 1],
    [{ status: 429, headers: {} }, 'throttled', undefined],
    [{ status: 403 }, 'forbidden', undefined],
    [{ status: 404 }, 'failed', undefined], // un backend que aún no tiene la ruta
    [{ status: 500 }, 'failed', undefined],
    [undefined, 'failed', undefined], // sin conexión
  ]) {
    reply = failsWith(response);
    await assert.rejects(readAgreements(101), { code, minutes });
    await assert.rejects(getReader(101), { code, minutes });
  }
});
