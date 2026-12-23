-- Habilitar la extensión btree_gist.
--
-- Necesaria para la restricción de exclusión que garantiza que un recurso
-- no tenga reservas solapadas en el tiempo:
--   EXCLUDE USING gist (recurso_id WITH =, rango WITH &&)
--
-- Se ejecuta automáticamente al inicializar la base de datos por primera vez
-- (directorio /docker-entrypoint-initdb.d de la imagen oficial de PostgreSQL).
CREATE EXTENSION IF NOT EXISTS btree_gist;
