/**
 * Persistencia de cuentas, sesiones y del libro de movimientos de créditos.
 *
 * El saldo de un jugador NO se guarda como un número: es la suma de sus movimientos. Cada
 * movimiento lleva un `motivo` y una `referencia`, y el par (usuario, motivo, referencia) es
 * único, así que anotar dos veces el mismo hecho (por ejemplo, el mismo cartón de la misma
 * partida) no duplica el movimiento. Es la base para acreditar pagos de forma idempotente más
 * adelante.
 */
export interface Usuario {
  id: string;
  /** Nombre de usuario para entrar, en minúsculas y único. */
  usuario: string;
  /** Nombre que se muestra en la sala (el que eligió en la bienvenida); null hasta elegirlo. */
  nombre: string | null;
  hashClave: string;
  creadoEn: Date;
}

export interface Sesion {
  tokenHash: string;
  usuarioId: string;
  venceEn: Date;
}

export type MotivoMovimiento =
  | "regalo_bienvenida"
  | "recarga_prueba"
  | "carton"
  | "premio"
  | "ajuste";

export interface NuevoMovimiento {
  usuarioId: string;
  /** Entero con signo: positivo suma créditos, negativo los resta. */
  monto: number;
  motivo: MotivoMovimiento;
  referencia: string;
}

export interface Movimiento extends NuevoMovimiento {
  id: string;
  creadoEn: Date;
}

export class UsuarioDuplicadoError extends Error {
  constructor() {
    super("usuario_duplicado");
  }
}

export interface Almacen {
  /** Lanza UsuarioDuplicadoError si el nombre de usuario ya existe. */
  crearUsuario(datos: { usuario: string; hashClave: string }): Promise<Usuario>;
  buscarUsuarioPorUsuario(usuario: string): Promise<Usuario | null>;
  buscarUsuarioPorId(id: string): Promise<Usuario | null>;
  actualizarNombre(usuarioId: string, nombre: string): Promise<void>;

  crearSesion(sesion: Sesion): Promise<void>;
  /** Devuelve la sesión solo si no venció. */
  buscarSesion(tokenHash: string): Promise<Sesion | null>;
  borrarSesion(tokenHash: string): Promise<void>;

  /** Devuelve false (y no anota nada) si ese (usuario, motivo, referencia) ya estaba anotado. */
  anotarMovimiento(movimiento: NuevoMovimiento): Promise<boolean>;
  saldo(usuarioId: string): Promise<number>;
  movimientos(usuarioId: string, limite?: number): Promise<Movimiento[]>;
}
