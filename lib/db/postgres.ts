import { randomUUID } from "node:crypto";

import { Pool, type PoolConfig } from "pg";

import {
  UsuarioDuplicadoError,
  type Almacen,
  type Movimiento,
  type NuevoMovimiento,
  type Sesion,
  type Usuario,
} from "./almacen";
import { ESQUEMA_SQL } from "./esquema";

interface FilaUsuario {
  id: string;
  usuario: string;
  nombre: string | null;
  hash_clave: string;
  creado_en: Date;
}

function aUsuario(fila: FilaUsuario): Usuario {
  return {
    id: fila.id,
    usuario: fila.usuario,
    nombre: fila.nombre,
    hashClave: fila.hash_clave,
    creadoEn: fila.creado_en,
  };
}

export class AlmacenPostgres implements Almacen {
  private pool: Pool;
  private listo: Promise<void> | null = null;

  constructor(config: PoolConfig) {
    this.pool = new Pool({ max: 5, ...config });
    this.pool.on("error", (error) => console.error("[db] error en el pool:", error.message));
  }

  /** Crea las tablas la primera vez que se usa la base. */
  private asegurarEsquema(): Promise<void> {
    this.listo ??= this.pool.query(ESQUEMA_SQL).then(() => undefined);
    this.listo.catch(() => {
      this.listo = null;
    });
    return this.listo;
  }

  private async query<T extends object>(sql: string, valores: unknown[] = []) {
    await this.asegurarEsquema();
    return this.pool.query<T>(sql, valores);
  }

  async cerrar(): Promise<void> {
    await this.pool.end();
  }

  async crearUsuario(datos: { usuario: string; hashClave: string }): Promise<Usuario> {
    try {
      const { rows } = await this.query<FilaUsuario>(
        `INSERT INTO usuario (id, usuario, hash_clave) VALUES ($1, $2, $3)
         RETURNING id, usuario, nombre, hash_clave, creado_en`,
        [randomUUID(), datos.usuario, datos.hashClave]
      );
      return aUsuario(rows[0]);
    } catch (error) {
      if ((error as { code?: string }).code === "23505") throw new UsuarioDuplicadoError();
      throw error;
    }
  }

  async buscarUsuarioPorUsuario(usuario: string): Promise<Usuario | null> {
    const { rows } = await this.query<FilaUsuario>(
      "SELECT id, usuario, nombre, hash_clave, creado_en FROM usuario WHERE usuario = $1",
      [usuario]
    );
    return rows[0] ? aUsuario(rows[0]) : null;
  }

  async buscarUsuarioPorId(id: string): Promise<Usuario | null> {
    const { rows } = await this.query<FilaUsuario>(
      "SELECT id, usuario, nombre, hash_clave, creado_en FROM usuario WHERE id = $1",
      [id]
    );
    return rows[0] ? aUsuario(rows[0]) : null;
  }

  async actualizarNombre(usuarioId: string, nombre: string): Promise<void> {
    await this.query("UPDATE usuario SET nombre = $2 WHERE id = $1", [usuarioId, nombre]);
  }

  async crearSesion(sesion: Sesion): Promise<void> {
    await this.query(
      "INSERT INTO sesion (token_hash, usuario_id, vence_en) VALUES ($1, $2, $3)",
      [sesion.tokenHash, sesion.usuarioId, sesion.venceEn]
    );
  }

  async buscarSesion(tokenHash: string): Promise<Sesion | null> {
    const { rows } = await this.query<{ token_hash: string; usuario_id: string; vence_en: Date }>(
      "SELECT token_hash, usuario_id, vence_en FROM sesion WHERE token_hash = $1 AND vence_en > now()",
      [tokenHash]
    );
    const fila = rows[0];
    return fila ? { tokenHash: fila.token_hash, usuarioId: fila.usuario_id, venceEn: fila.vence_en } : null;
  }

  async borrarSesion(tokenHash: string): Promise<void> {
    await this.query("DELETE FROM sesion WHERE token_hash = $1", [tokenHash]);
  }

  async anotarMovimiento(m: NuevoMovimiento): Promise<boolean> {
    const { rowCount } = await this.query(
      `INSERT INTO movimiento_credito (usuario_id, monto, motivo, referencia)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (usuario_id, motivo, referencia) DO NOTHING`,
      [m.usuarioId, m.monto, m.motivo, m.referencia]
    );
    return rowCount === 1;
  }

  async saldo(usuarioId: string): Promise<number> {
    const { rows } = await this.query<{ saldo: string }>(
      "SELECT COALESCE(SUM(monto), 0)::text AS saldo FROM movimiento_credito WHERE usuario_id = $1",
      [usuarioId]
    );
    return Number(rows[0].saldo);
  }

  async movimientos(usuarioId: string, limite = 50): Promise<Movimiento[]> {
    const { rows } = await this.query<{
      id: string;
      usuario_id: string;
      monto: number;
      motivo: Movimiento["motivo"];
      referencia: string;
      creado_en: Date;
    }>(
      `SELECT id::text, usuario_id, monto, motivo, referencia, creado_en
       FROM movimiento_credito WHERE usuario_id = $1 ORDER BY id DESC LIMIT $2`,
      [usuarioId, limite]
    );
    return rows.map((f) => ({
      id: f.id,
      usuarioId: f.usuario_id,
      monto: f.monto,
      motivo: f.motivo,
      referencia: f.referencia,
      creadoEn: f.creado_en,
    }));
  }
}
