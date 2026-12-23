// Pruebas de la ayuda con fuentes con el corredor de Node (npm test), sin navegador ni backend.
// Como en recommendations.test.mjs, un cliente falso ocupa el lugar de axios.js.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

const sent = [];
let reply;
const answers = async (...request) => {
  sent.push(request);
  return reply();
};
globalThis.fakeApi = { get: answers, post: answers };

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

const { canWriteAnswers, findPassages, writeAnswer } = await import('./knowledge.js');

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

test('solo redacta si el backend dice que puede', async () => {
  reply = () => ({ data: { available: true } });
  assert.equal(await canWriteAnswers(), true);
  reply = () => ({ data: { available: false } });
  assert.equal(await canWriteAnswers(), false);
  reply = failsWith({ status: 404 }); // un backend que aún no tiene la ruta
  assert.equal(await canWriteAnswers(), false);
});

test('la redacción que falla no es un error: los textos siguen valiendo', async () => {
  const data = { status: 'not_in_sources', passages: [] };
  reply = () => ({ data });
  assert.deepEqual(await writeAnswer('¿Cómo pago?'), data);

  for (const response of [{ status: 429 }, { status: 503 }, undefined]) {
    reply = failsWith(response);
    assert.equal((await writeAnswer('¿Cómo pago?')).status, 'unavailable');
  }
});
