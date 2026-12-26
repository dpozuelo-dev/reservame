# Plan del proyecto — ReservaMe

> Aplicación de reservas sin login público + dashboard de administración con login.
> Estado: plan cerrado, pendiente de implementación.

## 1. Objetivo

Aplicación de reservas (citas) sin necesidad de login para el cliente, con:

- Control de días abiertos para reservar.
- Tramos de 15 minutos.
- Horario configurable.
- Bloqueo de tiempo configurable según servicio y disponibilidad.
- Múltiples centros del mismo establecimiento.
- Trabajadores que ejecutan servicios en paralelo (n trabajadores).
- Dashboard de administración con login para gestionarlo todo.

## 2. Stack

| Capa | Tecnología |
|---|---|
| Frontend | Angular (standalone + signals) + `@ngx-translate/core` |
| Backend | Node.js + TypeScript + Fastify + Zod |
| Base de datos | PostgreSQL 16 (+ extensión `btree_gist`) |
| ORM | Drizzle (migraciones + queries) |
| Gestor de paquetes | pnpm (Node.js 24 vía nvm) |
| Desarrollo | Docker Compose (PostgreSQL), Mailpit (emails) |

Monorepo:

```
reservame/
├── frontend/      # Angular: web pública + dashboard admin
├── backend/       # API Node/TypeScript (Fastify)
├── shared/        # Tipos y esquemas Zod compartidos
├── docs/          # Documentación del proyecto
└── docker-compose.yml
```

## 3. Decisiones cerradas

| Tema | Decisión |
|---|---|
| Pagos | Ninguno en el MVP; el esquema deja hueco para Stripe (depósito o pago total) sin rehacer nada |
| Confirmación | Por defecto **pendiente de aprobación**; configurable por servicio para **auto-confirmar** |
| Trabajadores | Modelo por **recursos** (Opción B), con horario propio, bajas y vacaciones |
| Asignación | **Automática**, con especialización por servicio |
| Duración | Fija por servicio (con override por centro) |
| Multi-servicio | **Secuencial** (Opción 1): el cliente suma servicios al carrito y se apilan en orden |
| Reserva pendiente | **Bloquea el hueco** (escribe en `reserva_recursos` desde el primer momento) |
| Trabajador ↔ centro | Un trabajador pertenece a **un único centro** (rotación futura: tabla `recurso_centros`) |
| Zona horaria | `Europe/Madrid` por defecto, configurable (por centro) desde el dashboard |
| Cancelación | Política de 24 h por centro (configurable) |
| Identificación cliente | Nombre + email + teléfono; enlace de gestión por token |
| Notificaciones | Email primero (abstracción); WhatsApp/SMS después |
| i18n | Español por defecto, textos externalizados (`es`, `en`, `fr`, `de`) |

## 4. Modelo de datos

```
usuarios                # admins: email, password_hash (argon2id), activo
centros                 # nombre, slug, dirección, teléfono, timezone (default Europe/Madrid),
                        #   politica_cancelacion_horas (24), activo
servicios               # nombre, slug, descripción, duracion_min (múltiplo 15),
                        #   preparacion_antes/despues_min, precio, color,
                        #   recursos_requeridos (default 1), auto_confirmar (default false), activo
centro_servicios        # servicios ofrecidos por centro + overrides (precio, duración)
recursos                # trabajadores: centro_id, nombre, tipo, activo
recurso_servicios       # especialización (sin filas = hace todos los servicios)
horario_semanal         # centro: día ISO, apertura, cierre (varias franjas/día)
recurso_horario_semanal # trabajador: su jornada (sin filas = hereda la del centro)
excepciones             # centro: fecha, tipo (cerrado | horario_especial)
recurso_excepciones     # bajas/vacaciones: recurso, rango de fechas, motivo
reservas                # centro, cliente (nombre/email/teléfono), inicio, fin,
                        #   duracion_total, precio_total (snapshots), estado,
                        #   token_gestion (uuid), locale, ip, notas
reserva_servicios       # N servicios por reserva: orden, precio_aplicado, duracion_aplicada
reserva_recursos        # segmentos: recurso_id, rango tstzrange
                        #   → EXCLUDE USING gist (recurso_id WITH =, rango WITH &&)
pagos                   # FUTURO (Stripe): reserva_id, proveedor, payment_intent, importe, estado
```

### Notas del modelo

- Los **slots se calculan al vuelo**, nunca se guardan.
- `reserva_recursos` es donde vive la garantía de no-doble-reserva (restricción de exclusión).
- `precio_aplicado` / `duracion_aplicada` son *snapshots*: cambios futuros no afectan a reservas pasadas.
- Con multi-servicio se elimina `servicio_id` de `reservas`; el detalle vive en `reserva_servicios`.

## 5. Mecanismos clave

### Disponibilidad (calculada)

Para un carrito ordenado `[S1, S2, …]` se divide en tramos:

1. Tramo `i` ocupa `[inicio + suma(duraciones anteriores), inicio + suma(duraciones hasta i))`.
2. Cada tramo es viable si hay `recursos_requeridos(Si)` trabajadores que cumplan **todo** a la vez:
   - Pertenecen al centro y están activos.
   - Pueden hacer el servicio (están en `recurso_servicios`, o su lista está vacía).
   - Trabajan en ese rango (jornada propia o del centro, sin excepción propia ni del centro), en la zona horaria del centro.
   - Están libres (sin solape en `reserva_recursos`).
3. Un hueco de inicio es válido si **todos** los tramos lo son.

### Asignación automática

Por tramo, se eligen los primeros trabajadores libres válidos (determinista, por `id`).

- Mejora anotada (no MVP): si dos servicios secuenciales los puede hacer el mismo trabajador, asignarle la misma persona para evitar cambios de mano.
- Cada tramo incluye su propia preparación (`duracion + preparacion_antes/despues`), así los márgenes se respetan al apilar.

### Estados de reserva

```
crear ──► auto_confirmar=true → confirmada
      └─► auto_confirmar=false → pendiente  (bloquea el hueco)

pendiente ──► confirmada (admin) | cancelada (admin o cliente)
confirmada ──► cancelada (cliente solo si falta > 24 h, admin siempre)
```

Futuro: `completada`, `no_presentado`.

### Seguridad

- Sin login público: enlace de gestión por `token_gestion` (uuid) + límite de peticiones por IP.
- Admin: login con cookie httpOnly.

## 6. i18n

- Frontend: cambio de idioma en tiempo de ejecución con `@ngx-translate/core`.
- Backend: idioma por `Accept-Language` / `locale` de la reserva.
- Plantillas de email y mensajes de error externalizados.

## 7. Futuro (no en MVP)

- **Stripe**: depósito o pago total (el esquema ya lo permite).
- **Solapamiento paralelo**: solo cambia el algoritmo de asignación, no el esquema.
- **Rotación de trabajadores entre centros** (`recurso_centros`).
- **Retención temporal del hueco**, CAPTCHA, no-show, WhatsApp/SMS.

## 8. Fases

1. **Cimientos**: repo, Docker, Fastify + health check, Drizzle + migraciones, seed de ejemplo.
2. **Motor de disponibilidad**: CRUD de centros/servicios/recursos/horarios/excepciones + cálculo de slots y asignación por tramos. **Con tests unitarios** (mayor riesgo técnico).
3. **Reserva pública (Angular)**: centro → carrito de servicios → día → hora → datos → confirmación; enlace de gestión y cancelación 24 h.
4. **Dashboard admin**: login, agenda por centro/día, aprobar/rechazar, CRUD completo y ajustes.
5. **Notificaciones**: email (abstracción + Mailpit en dev), confirmaciones, recordatorios e i18n.
6. **Evolución**: Stripe, paralelo, rotación, CAPTCHA.

### Desglose de la Fase 1 — Cimientos

| # | Sub-plan | Entregable principal | Criterio de aceptación |
|---|---|---|---|
| 1.1 | Cimientos del repo | pnpm workspace, `package.json` raíz y backend, `.nvmrc` (24), `tsconfig.base.json`, `.gitignore`, README | `pnpm install` sin errores; estructura `frontend/ backend/ shared/ docs/`; TypeScript compila limpio |
| 1.2 | Entorno de desarrollo (Docker) | `docker-compose.yml` (PostgreSQL 16 + `btree_gist`, Mailpit), `.env.example` | `docker compose up -d`; `pg_isready` OK; `CREATE EXTENSION btree_gist`; Mailpit accesible |
| 1.3 | Backend Fastify + health check | app Fastify en TS, `GET /health`, scripts `dev`/`build`/`test` | Arranca; `/health` → 200; tests de `availability` en verde |
| 1.4 | Drizzle + migraciones | `drizzle.config.ts`, schema del modelo, 1ª migración, scripts `db:generate`/`db:migrate` | La migración aplica y las tablas aparecen en `psql` |
| 1.5 | Seed de ejemplo | Script de seed (centro, servicios, recursos, horario semanal) | Seed idempotente; datos consultables desde `psql` |

### Estrategia de testing

- Tests unitarios para cálculo de slots y asignación.
- Test de integración que dispare dos reservas concurrentes sobre el mismo recurso para verificar que la restricción de exclusión rechaza una.

## 9. Estado

- [x] Definición del modelo y decisiones
- [ ] Fase 1 — Cimientos
  - [x] 1.1 Cimientos del repo
  - [x] 1.2 Entorno de desarrollo (Docker)
  - [x] 1.3 Backend Fastify + health check
  - [ ] 1.4 Drizzle + migraciones
  - [ ] 1.5 Seed de ejemplo
- [ ] Fase 2 — Motor de disponibilidad
- [ ] Fase 3 — Reserva pública
- [ ] Fase 4 — Dashboard admin
- [ ] Fase 5 — Notificaciones
- [ ] Fase 6 — Evolución
