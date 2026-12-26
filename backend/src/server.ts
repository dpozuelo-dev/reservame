// backend/src/server.ts
//
// Entry point del backend. Arranca la app sobre el puerto y host indicados
// por el entorno (por defecto 127.0.0.1:3000).
//
// Uso en desarrollo:  pnpm --filter @reservame/backend dev

import { buildApp } from './app.ts';

const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? '127.0.0.1';

const app = buildApp();

try {
  const address = await app.listen({ port, host });
  console.log(`API escuchando en ${address}`);
} catch (err) {
  console.error(err);
  process.exit(1);
}
