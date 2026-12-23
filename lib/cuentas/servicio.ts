import { createHash, randomBytes } from "node:crypto";

import { CREDITOS_INICIALES, regalosDePruebaActivos } from "@/lib/config";
import { UsuarioDuplicadoError, type Usuario } from "@/lib/db/almacen";
import { obtenerAlmacen } from "@/lib/db";

import { hashearClave, obtenerHashSenuelo, verificarClave } from "./clave";

export const DURACION_SESION_MS = 30 * 24 * 60 * 60 * 1000;

const USUARIO_REGEX = /^[a-z0-9_.]{3,20}$/;
const CLAVE_MIN = 8;
const CLAVE_MAX = 128;

export type ErrorCuenta =
  | "usuario_invalido"
  | "clave_invalida"
  | "usuario_duplicado"
  | "credenciales_invalidas";

export type ResultadoCuenta =
  | { ok: true; usuario: Usuario; token: string }
  | { ok: false; error: ErrorCuenta };

export function normalizarUsuario(valor: unknown): string | null {
  if (typeof valor !== "string") return null;
  const usuario = valor.trim().toLowerCase();
  return USUARIO_REGEX.test(usuario) ? usuario : null;
}

function claveValida(valor: unknown): valor is string {
  return typeof valor === "string" && valor.length >= CLAVE_MIN && valor.length <= CLAVE_MAX;
}

/** Solo se guarda el hash del token: si alguien lee la base, no puede usar las sesiones. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

async function abrirSesion(usuario: Usuario): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await obtenerAlmacen().crearSesion({
    tokenHash: hashToken(token),
    usuarioId: usuario.id,
    venceEn: new Date(Date.now() + DURACION_SESION_MS),
  });
  return token;
}

export async function registrar(usuarioCrudo: unknown, clave: unknown): Promise<ResultadoCuenta> {
  const usuario = normalizarUsuario(usuarioCrudo);
  if (!usuario) return { ok: false, error: "usuario_invalido" };
  if (!claveValida(clave)) return { ok: false, error: "clave_invalida" };

  const almacen = obtenerAlmacen();
  let creado: Usuario;
  try {
    creado = await almacen.crearUsuario({ usuario, hashClave: await hashearClave(clave) });
  } catch (error) {
    if (error instanceof UsuarioDuplicadoError) return { ok: false, error: "usuario_duplicado" };
    throw error;
  }
  if (regalosDePruebaActivos()) {
    // Referencia = id del usuario: el regalo de bienvenida se anota una sola vez por cuenta.
    await almacen.anotarMovimiento({
      usuarioId: creado.id,
      monto: CREDITOS_INICIALES,
      motivo: "regalo_bienvenida",
      referencia: creado.id,
    });
  }
  return { ok: true, usuario: creado, token: await abrirSesion(creado) };
}

export async function ingresar(usuarioCrudo: unknown, clave: unknown): Promise<ResultadoCuenta> {
  const usuario = normalizarUsuario(usuarioCrudo);
  const encontrado = usuario ? await obtenerAlmacen().buscarUsuarioPorUsuario(usuario) : null;
  // Siempre se calcula un hash, exista o no el usuario, para no revelar cuáles existen.
  const hash = encontrado?.hashClave ?? (await obtenerHashSenuelo());
  const coincide = typeof clave === "string" && clave.length <= CLAVE_MAX && (await verificarClave(clave, hash));
  if (!encontrado || !coincide) return { ok: false, error: "credenciales_invalidas" };
  return { ok: true, usuario: encontrado, token: await abrirSesion(encontrado) };
}

export async function usuarioDeSesion(token: string | null): Promise<Usuario | null> {
  if (!token) return null;
  const almacen = obtenerAlmacen();
  const sesion = await almacen.buscarSesion(hashToken(token));
  if (!sesion) return null;
  return almacen.buscarUsuarioPorId(sesion.usuarioId);
}

export async function cerrarSesion(token: string | null): Promise<void> {
  if (token) await obtenerAlmacen().borrarSesion(hashToken(token));
}
