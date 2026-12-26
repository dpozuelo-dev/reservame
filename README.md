# ReservaMe

Aplicación de reservas (citas) sin login público + dashboard de administración con login.

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | Angular (standalone + signals) |
| Backend | Node.js + TypeScript + Fastify + Zod |
| Base de datos | PostgreSQL 16 |
| ORM | Drizzle |
| Gestor de paquetes | pnpm (Node.js 24 vía nvm) |

## Estructura

```
reservame/
├── frontend/   # Angular: web pública + dashboard admin (Fase 3)
├── backend/    # API Node/TypeScript (Fastify)
├── shared/     # Tipos y esquemas Zod compartidos
├── docs/       # Documentación del proyecto
└── docker-compose.yml  # (Fase 1.2)
```

## Requisitos

- Node.js 24 (`nvm use`)
- pnpm (standalone)

## Puesta en marcha

```bash
nvm use        # activa Node 24
pnpm install   # instala dependencias del workspace
pnpm typecheck # comprueba tipos en todos los paquetes
pnpm -r test   # ejecuta los tests (a partir de la Fase 1.3)
pnpm --filter @reservame/backend dev   # arranca la API en http://127.0.0.1:3000 (GET /health)
```

> Estado y plan detallado: [`docs/plan.md`](docs/plan.md).

## License

Copyright (c) 2026 Daniel Pozuelo.
All rights reserved.

This repository is publicly available for portfolio
and educational viewing purposes.

No permission is granted to use, copy, modify,
or distribute this software.
