// Pruebas de findPassages con el corredor de Node (npm test), sin navegador ni backend.
// Como en recommendations.test.mjs, un cliente falso ocupa el lugar de axios.js.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

const sent = [];
let reply;
globalThis.fakeApi = {
  post: async (...request) => {
    sent.push(request);
    return reply();
  },
};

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

const { findPassages } = await import('./knowledge.js');

const failsWith = (response) => () => {
  throw Object.assign(new Error('falló'), { response });
};

test('la pregunta va en el cuerpo y nunca en la dirección', async () => {
  sent.length = 0;
  const data = { answered: true, passages: [{ key: 'precio#1' }] };
  reply = () => ({ data });

  assert.deepEqual(await findPassages('¿Cómo se calcula el precio de una orden?'), data);
  assert.deepEqual(sent, [['/knowledge/', { question: '¿Cómo se calcula el precio de una orden?' }]]);
});

test('cada fallo lleva el motivo con el que la pantalla elige el aviso', async () => {
  for (const [response, code] of [
    [{ status: 429 }, 'throttled'],
    [{ status: 400 }, 'invalid'],
    [{ status: 503 }, 'failed'],
    [undefined, 'failed'], // sin conexión
  ]) {
    reply = failsWith(response);
    await assert.rejects(findPassages('¿Cómo pago?'), { code });
  }
});
