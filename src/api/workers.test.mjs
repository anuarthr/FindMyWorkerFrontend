// Pruebas de getWorkers con el corredor de Node (npm test), sin navegador ni backend.
// Como en knowledge.test.mjs, un cliente falso ocupa el lugar de axios.js.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

const sent = [];
let data;
globalThis.fakeWorkersApi = {
  get: async (...request) => {
    sent.push(request);
    return { data };
  },
};

registerHooks({
  resolve: (specifier, context, nextResolve) => (
    specifier === './axios'
      ? { url: 'data:text/javascript,export default globalThis.fakeWorkersApi', shortCircuit: true }
      : nextResolve(specifier, context)
  ),
});

const { getWorkers } = await import('./workers.js');

test('la página siguiente se pide con los mismos filtros y dice cuántos hay en total', async () => {
  const filters = { category: 'PLUMBER', sortBy: '-average_rating', userLocation: { lat: 11.24, lng: -74.2 }, radius: 50 };
  const params = { profession: 'PLUMBER', ordering: '-average_rating', lat: 11.24, lng: -74.2, radius: 50 };

  data = { count: 11, next: 'http://api/workers/?page=2', results: [{ id: 1 }] };
  assert.deepEqual(await getWorkers(filters), { workers: [{ id: 1 }], count: 11, hasMore: true });

  data = { count: 11, next: null, results: [{ id: 2 }] };
  assert.deepEqual(await getWorkers(filters, 2), { workers: [{ id: 2 }], count: 11, hasMore: false });

  assert.deepEqual(sent, [['/workers/', { params }], ['/workers/', { params: { ...params, page: 2 } }]]);
});
