// Pruebas de lo que manda searchWorkers con el corredor de Node (npm test), sin
// navegador ni backend. recommendations.js importa axios.js, que solo carga con
// Vite: aquí ocupa su lugar un cliente falso que apunta cada petición.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

const sent = [];
globalThis.fakeApi = {
  post: async (url, body) => {
    sent.push({ url, body });
    return { data: {} };
  },
};

registerHooks({
  resolve: (specifier, context, nextResolve) => (
    specifier === './axios'
      ? { url: 'data:text/javascript,export default globalThis.fakeApi', shortCircuit: true }
      : nextResolve(specifier, context)
  ),
});

const { searchWorkers } = await import('./recommendations.js');

/** La única petición que salió al buscar con estos parámetros. */
async function requestFor(params) {
  sent.length = 0;
  await searchWorkers(params);
  assert.equal(sent.length, 1);
  return sent[0];
}

test('sin ubicación pide hybrid y no manda coordenadas ni radio', async () => {
  // El buscador pasa siempre el radio y el oficio de sus filtros, aunque no se toquen;
  // con un radio sin coordenadas el backend responde 400.
  const { url, body } = await requestFor({
    searchQuery: 'se me tapó el lavaplatos',
    lat: undefined,
    lon: undefined,
    serviceCategory: '',
    maxDistanceKm: 50,
  });

  assert.equal(url, '/users/workers/recommend/');
  assert.deepEqual(body, {
    query: 'se me tapó el lavaplatos',
    language: 'es',
    strategy: 'hybrid',
    top_n: 10,
  });
});

test('con ubicación pide hybrid y manda las coordenadas y el radio', async () => {
  const { url, body } = await requestFor({
    searchQuery: 'se me tapó el lavaplatos',
    lat: 11.2404,
    lon: -74.199,
    serviceCategory: 'PLUMBER',
    maxDistanceKm: 20,
  });

  assert.equal(url, '/users/workers/recommend/');
  assert.deepEqual(body, {
    query: 'se me tapó el lavaplatos',
    language: 'es',
    strategy: 'hybrid',
    top_n: 10,
    profession: 'PLUMBER',
    latitude: 11.2404,
    longitude: -74.199,
    max_distance_km: 20,
  });
});

test('un 400 pasa lo que explica el servidor y, si no lo explica, el fallo entero', async (context) => {
  const failure = (data) => Object.assign(new Error('Request failed with status code 400'), { response: { status: 400, data } });
  context.mock.method(console, 'error', () => {});
  const failWith = (data) => {
    context.mock.method(globalThis.fakeApi, 'post', async () => { throw failure(data); });
    return searchWorkers({ searchQuery: 'plomero' });
  };

  await assert.rejects(failWith({ query: ['Escribe más.'] }), (error) => error.message === 'Escribe más.' && !error.response);
  // Con `response`, la pantalla sabe que tiene que poner su propio aviso
  await assert.rejects(failWith({ latitude: ['x'] }), (error) => error.response.status === 400);
});
