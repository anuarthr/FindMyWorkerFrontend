// Pruebas con el corredor de Node (npm test), sin navegador.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

// constants.js lee import.meta.env, que solo existe con Vite
const CONSTANTS = "export const STORAGE_KEYS = { AGENT_CONVERSATION: 'agent_conversation' }";
registerHooks({
  resolve: (specifier, context, nextResolve) => (
    specifier === '../config/constants'
      ? { url: `data:text/javascript,${encodeURIComponent(CONSTANTS)}`, shortCircuit: true }
      : nextResolve(specifier, context)
  ),
});
const stored = new Map();
globalThis.localStorage = {
  getItem: (key) => stored.get(key) ?? null,
  setItem: (key, value) => stored.set(key, value),
  removeItem: (key) => stored.delete(key),
};

const { forgetConversation, saveConversation, savedConversation } = await import('./agentConversation.js');

test('cada cuenta sigue la suya', () => {
  saveConversation(10, 'de-ana');
  assert.equal(savedConversation(11), null);
  saveConversation(11, 'de-carla');
  forgetConversation(11, 'de-carla');
  assert.deepEqual([savedConversation(10), savedConversation(11)], ['de-ana', null]);
});

test('borrar en una pestaña no olvida la que empezó otra', () => {
  saveConversation(10, 'vieja');
  saveConversation(10, 'nueva');
  forgetConversation(10, 'vieja');
  assert.equal(savedConversation(10), 'nueva');
});
