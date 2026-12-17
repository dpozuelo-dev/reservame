-- Ejemplo autocontenido de la restricción de exclusión (EXCLUDE USING gist)
-- Demuestra por qué garantiza que no haya dobles reservas, incluso con concurrencia.
--
-- Requisitos: PostgreSQL 16+ (el entorno de desarrollo de este proyecto).
-- Ejecutar con:  psql -h localhost -U reservame -d reservame -f docs/examples/exclusion-constraint.sql
--
-- NOTA: el bloque de "concurrencia" al final requiere DOS sesiones simultáneas,
-- por eso está separado y comentado.

-- 0. Extensión necesaria para mezclar `=` y operadores de rango en GiST
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- 1. Tabla de segmentos de reserva (versión simplificada de nuestro modelo)
CREATE TABLE reserva_recursos (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  reserva_id  bigint NOT NULL,          -- a qué reserva pertenece
  recurso_id  bigint NOT NULL,          -- qué trabajador
  rango       tstzrange NOT NULL        -- cuándo: [inicio, fin)
);

-- 2. La restricción de exclusión
ALTER TABLE reserva_recursos
  ADD CONSTRAINT reserva_recursos_sin_solape
  EXCLUDE USING gist (recurso_id WITH =, rango WITH &&);

-- 3. Primera reserva: trabajador 1, de 09:00 a 10:00  → OK (INSERT 0 1)
INSERT INTO reserva_recursos (reserva_id, recurso_id, rango)
VALUES (100, 1, '[2026-12-15 09:00+01, 2026-12-15 10:00+01)');

-- 4. Reserva adyacente: trabajador 1, de 10:00 a 11:00 → OK (intervalo semiabierto)
INSERT INTO reserva_recursos (reserva_id, recurso_id, rango)
VALUES (101, 1, '[2026-12-15 10:00+01, 2026-12-15 11:00+01)');

-- 5. Solape en el MISMO trabajador → RECHAZADO (ERROR 23P01, exclusion_violation)
-- INSERT INTO reserva_recursos (reserva_id, recurso_id, rango)
-- VALUES (102, 1, '[2026-12-15 09:30+01, 2026-12-15 10:30+01)');

-- 6. Mismo hueco, OTRO trabajador → OK (servicio en paralelo)
INSERT INTO reserva_recursos (reserva_id, recurso_id, rango)
VALUES (103, 2, '[2026-12-15 09:30+01, 2026-12-15 10:30+01)');

-- 7. Liberar un hueco al cancelar (borrar los segmentos)
-- DELETE FROM reserva_recursos WHERE reserva_id = 100;

-- =====================================================================
-- CONCURRENCIA: requiere DOS sesiones simultáneas (dos terminales psql)
-- =====================================================================

-- Terminal 1 (NO hagas COMMIT todavía):
--   BEGIN;
--   INSERT INTO reserva_recursos (reserva_id, recurso_id, rango)
--   VALUES (200, 3, '[2026-12-15 12:00+01, 2026-12-15 13:00+01)');

-- Terminal 2 (intenta el mismo hueco): se queda BLOQUEADA esperando a la 1
--   BEGIN;
--   INSERT INTO reserva_recursos (reserva_id, recurso_id, rango)
--   VALUES (201, 3, '[2026-12-15 12:00+01, 2026-12-15 13:00+01)');

-- Ahora Terminal 1 hace:  COMMIT;
--   → La Terminal 2 se despierta y recibe ERROR 23P01 (exclusion_violation).
-- Si en cambio Terminal 1 hubiera hecho ROLLBACK, la Terminal 2 proseguiría sin error.

-- =====================================================================
-- LIMPIEZA (opcional, para volver a ejecutar el script desde cero)
-- =====================================================================
-- DROP TABLE IF EXISTS reserva_recursos;
