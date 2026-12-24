// Pruebas del asistente para contratar con el corredor de Node (npm test), sin navegador ni backend.
// Como en knowledge.test.mjs, un cliente falso ocupa el lugar de axios.js.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

const sent = [];
let reply;
const request = (method) => async (...args) => {
  sent.push([method, ...args]);
  return reply();
};
globalThis.fakeApi = { get: request('get'), post: request('post'), delete: request('delete') };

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

const { deleteConversation, isAgentOn, readConversation, sendMessage, startConversation } = await import('./agent.js');

const failsWith = (response) => () => {
  throw Object.assign(new Error('falló'), { response });
};

test('cada acción pide lo suyo', async () => {
  const data = { id: 'c1', busy: false, messages: [] };
  reply = () => ({ data });
  assert.equal(await startConversation(), data);
  assert.equal(await readConversation('c1'), data);
  await sendMessage('c1', 'Se me tapó el sanitario');
  await deleteConversation('c1');

  assert.deepEqual(sent, [
    ['post', '/agent/conversations/'],
    ['get', '/agent/conversations/c1/'],
    ['post', '/agent/conversations/c1/messages/', { text: 'Se me tapó el sanitario' }],
    ['delete', '/agent/conversations/c1/'],
  ]);
});

test('apagado no es lo mismo que no saberlo', async () => {
  for (const available of [true, false]) {
    reply = () => ({ data: { available } });
    assert.equal(await isAgentOn(), available);
  }
  reply = failsWith({ status: 404 });
  assert.equal(await isAgentOn(), false, 'un backend sin la ruta');
  reply = failsWith({ status: 500 });
  await assert.rejects(isAgentOn(), { code: 'failed' });
});

test('cada fallo lleva el motivo con el que la pantalla decide', async () => {
  for (const [response, code] of [
    [{ status: 404 }, 'missing'],
    [{ status: 409 }, 'busy'],
    [{ status: 429 }, 'throttled'],
    [{ status: 400 }, 'invalid'],
    [{ status: 503 }, 'failed'],
    [undefined, 'failed'],
  ]) {
    reply = failsWith(response);
    await assert.rejects(sendMessage('c1', 'Hola'), { code });
  }
});
