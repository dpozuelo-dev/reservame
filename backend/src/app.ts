// backend/src/app.ts
//
// Construye la instancia de Fastify con sus rutas.
//
// Se separa del entry point (server.ts) para poder probar las rutas con
// `app.inject()` sin abrir un puerto de red. Las rutas reales de negocio
// (reservas, centros, etc.) llegarán en fases posteriores.

import Fastify from 'fastify';

export function buildApp() {
  const app = Fastify();

  app.get('/health', async () => ({ status: 'ok' }));

  return app;
}
