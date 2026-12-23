import { randomUUID } from "node:crypto";

import {
  UsuarioDuplicadoError,
  type Almacen,
  type Movimiento,
  type NuevoMovimiento,
  type Sesion,
  type Usuario,
} from "./almacen";

/**
 * Almacén en memoria: para las pruebas y para correr el juego sin DATABASE_URL. Se pierde al
 * reiniciar el proceso, igual que el juego antes de tener base de datos.
 */
export class AlmacenEnMemoria implements Almacen {
  private usuarios = new Map<string, Usuario>();
  private sesiones = new Map<string, Sesion>();
  private libro: Movimiento[] = [];
  private claves = new Set<string>();
  private siguienteId = 1;

  async crearUsuario(datos: { usuario: string; hashClave: string }): Promise<Usuario> {
    if (await this.buscarUsuarioPorUsuario(datos.usuario)) throw new UsuarioDuplicadoError();
    const usuario: Usuario = {
      id: randomUUID(),
      usuario: datos.usuario,
      nombre: null,
      hashClave: datos.hashClave,
      creadoEn: new Date(),
    };
    this.usuarios.set(usuario.id, usuario);
    return { ...usuario };
  }

  async buscarUsuarioPorUsuario(usuario: string): Promise<Usuario | null> {
    for (const u of Array.from(this.usuarios.values())) {
      if (u.usuario === usuario) return { ...u };
    }
    return null;
  }

  async buscarUsuarioPorId(id: string): Promise<Usuario | null> {
    const u = this.usuarios.get(id);
    return u ? { ...u } : null;
  }

  async actualizarNombre(usuarioId: string, nombre: string): Promise<void> {
    const u = this.usuarios.get(usuarioId);
    if (u) u.nombre = nombre;
  }

  async crearSesion(sesion: Sesion): Promise<void> {
    this.sesiones.set(sesion.tokenHash, { ...sesion });
  }

  async buscarSesion(tokenHash: string): Promise<Sesion | null> {
    const s = this.sesiones.get(tokenHash);
    if (!s) return null;
    if (s.venceEn.getTime() <= Date.now()) {
      this.sesiones.delete(tokenHash);
      return null;
    }
    return { ...s };
  }

  async borrarSesion(tokenHash: string): Promise<void> {
    this.sesiones.delete(tokenHash);
  }

  async anotarMovimiento(m: NuevoMovimiento): Promise<boolean> {
    const clave = `${m.usuarioId}|${m.motivo}|${m.referencia}`;
    if (this.claves.has(clave)) return false;
    this.claves.add(clave);
    this.libro.push({ ...m, id: String(this.siguienteId++), creadoEn: new Date() });
    return true;
  }

  async saldo(usuarioId: string): Promise<number> {
    return this.libro
      .filter((m) => m.usuarioId === usuarioId)
      .reduce((total, m) => total + m.monto, 0);
  }

  async movimientos(usuarioId: string, limite = 50): Promise<Movimiento[]> {
    return this.libro
      .filter((m) => m.usuarioId === usuarioId)
      .slice(-limite)
      .reverse()
      .map((m) => ({ ...m }));
  }
}
