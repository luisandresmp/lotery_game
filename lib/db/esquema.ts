/**
 * Esquema de la base. Se aplica solo al arrancar (todo es IF NOT EXISTS), así que no hace falta
 * una herramienta de migraciones para esta primera versión.
 */
export const ESQUEMA_SQL = `
CREATE TABLE IF NOT EXISTS usuario (
  id          uuid PRIMARY KEY,
  usuario     text NOT NULL UNIQUE,
  nombre      text,
  hash_clave  text NOT NULL,
  creado_en   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sesion (
  token_hash  text PRIMARY KEY,
  usuario_id  uuid NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
  vence_en    timestamptz NOT NULL,
  creada_en   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sesion_usuario_idx ON sesion (usuario_id);

CREATE TABLE IF NOT EXISTS movimiento_credito (
  id          bigserial PRIMARY KEY,
  usuario_id  uuid NOT NULL REFERENCES usuario(id),
  monto       integer NOT NULL,
  motivo      text NOT NULL,
  referencia  text NOT NULL,
  creado_en   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (usuario_id, motivo, referencia)
);

-- En Supabase, el esquema public también se expone por su API REST. Con RLS activo y sin
-- políticas, esa API no ve ni toca estas tablas; el juego entra con el usuario dueño de la
-- base, que no pasa por RLS. En un Postgres común esto no cambia nada.
ALTER TABLE usuario ENABLE ROW LEVEL SECURITY;
ALTER TABLE sesion ENABLE ROW LEVEL SECURITY;
ALTER TABLE movimiento_credito ENABLE ROW LEVEL SECURITY;
`;
