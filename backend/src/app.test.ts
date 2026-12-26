// backend/src/app.test.ts
//
// Verifica el endpoint de health sin abrir un puerto real, usando
// `app.inject()` (inyecta la petición directamente en el router de Fastify).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from './app.ts';

test('GET /health responde 200 con status ok', async () => {
  const app = buildApp();

  const response = await app.inject({ method: 'GET', url: '/health' });

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.json(), { status: 'ok' });

  await app.close();
});
