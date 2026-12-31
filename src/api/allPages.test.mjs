import assert from 'node:assert/strict';
import { test } from 'node:test';

import { allPages } from './allPages.js';

test('junta las páginas en orden y no pide una de más', async () => {
  const pages = [
    { results: [1, 2], next: '/?page=2' },
    { results: [3, 4], next: '/?page=3' },
    { results: [5], next: null },
  ];
  const asked = [];

  const items = await allPages(async (page) => {
    asked.push(page);
    return pages[page - 1];
  });

  assert.deepEqual(items, [1, 2, 3, 4, 5]);
  assert.deepEqual(asked, [1, 2, 3]);
});

test('si una página falla, no devuelve una lista a medias', async () => {
  await assert.rejects(allPages(async (page) => {
    if (page === 2) throw new Error('sin conexión');
    return { results: [1], next: '/?page=2' };
  }), /sin conexión/);
});
