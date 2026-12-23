import { NextRequest, NextResponse } from "next/server";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_BODY_BYTES = 2048;

export function esTokenValido(valor: unknown): valor is string {
  return typeof valor === "string" && UUID_REGEX.test(valor);
}

export function esEnteroEnRango(valor: unknown, min: number, max: number): valor is number {
  return typeof valor === "number" && Number.isInteger(valor) && valor >= min && valor <= max;
}

/**
 * IP del cliente, best-effort. Detrás de un proxy de confianza se usa el último salto de
 * X-Forwarded-For (el que añadió el proxy más cercano, no el que el cliente pudo falsear).
 * Sin proxy la cabecera es controlada por el atacante: el límite por IP es una defensa en
 * profundidad, no una garantía — ver SECURITY.md.
 */
export function ipDe(request: NextRequest): string {
  const reenviada = request.headers.get("x-forwarded-for");
  if (reenviada) {
    const saltos = reenviada.split(",").map((s) => s.trim()).filter(Boolean);
    const ultimo = saltos[saltos.length - 1];
    if (ultimo) return ultimo.slice(0, 64);
  }
  return request.headers.get("x-real-ip")?.slice(0, 64) ?? "desconocida";
}

interface Cubo {
  cuenta: number;
  reinicia: number;
}

declare global {
  // eslint-disable-next-line no-var
  var __loteriaLimites: Map<string, Cubo> | undefined;
}
const cubos: Map<string, Cubo> = globalThis.__loteriaLimites ?? new Map();
globalThis.__loteriaLimites = cubos;

/** Ventana fija: devuelve false si `clave` superó `max` eventos dentro de `ventanaMs`. */
export function permitir(clave: string, max: number, ventanaMs: number): boolean {
  const ahora = Date.now();
  if (cubos.size > 5000) {
    cubos.forEach((cubo, k) => {
      if (cubo.reinicia <= ahora) cubos.delete(k);
    });
    if (cubos.size > 5000) cubos.clear();
  }
  const cubo = cubos.get(clave);
  if (!cubo || cubo.reinicia <= ahora) {
    cubos.set(clave, { cuenta: 1, reinicia: ahora + ventanaMs });
    return true;
  }
  cubo.cuenta += 1;
  return cubo.cuenta <= max;
}

function error(status: number, codigo: string): NextResponse {
  return NextResponse.json({ error: codigo }, { status });
}

/** Defensa CSRF: una petición de otro origen nunca debe poder mutar el estado de la sala. */
export function origenValido(request: NextRequest): boolean {
  const sitio = request.headers.get("sec-fetch-site");
  if (sitio && sitio !== "same-origin" && sitio !== "none") return false;
  const origen = request.headers.get("origin");
  if (origen) {
    try {
      return new URL(origen).host === request.headers.get("host");
    } catch {
      return false;
    }
  }
  return true;
}

type Cuerpo = { ok: true; body: Record<string, unknown> } | { ok: false; response: NextResponse };

/**
 * Entrada común de todas las rutas POST: origen same-origin, Content-Type JSON, cuerpo acotado
 * (2 KB), límite por IP y JSON que sea un objeto plano. Devuelve la respuesta de error lista.
 */
export async function leerCuerpoSeguro(
  request: NextRequest,
  { maxPorMinuto = 120 }: { maxPorMinuto?: number } = {}
): Promise<Cuerpo> {
  if (!origenValido(request)) return { ok: false, response: error(403, "origen_invalido") };
  if (!permitir(`ip:${ipDe(request)}`, maxPorMinuto, 60_000)) {
    return { ok: false, response: error(429, "demasiadas_peticiones") };
  }
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return { ok: false, response: error(415, "content_type_invalido") };
  }
  const declarado = Number(request.headers.get("content-length") ?? "0");
  if (!Number.isFinite(declarado) || declarado > MAX_BODY_BYTES) {
    return { ok: false, response: error(413, "cuerpo_demasiado_grande") };
  }
  const texto = await request.text();
  if (texto.length > MAX_BODY_BYTES) {
    return { ok: false, response: error(413, "cuerpo_demasiado_grande") };
  }
  let parsed: unknown;
  try {
    parsed = texto ? JSON.parse(texto) : {};
  } catch {
    return { ok: false, response: error(400, "json_invalido") };
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return { ok: false, response: error(400, "json_invalido") };
  }
  return { ok: true, body: parsed as Record<string, unknown> };
}

export const COOKIE_JUGADOR = "lot_pid";

/** Lee el secreto de jugador desde la cookie HttpOnly (nunca del cuerpo ni de la URL). */
export function leerTokenCookie(request: NextRequest): string | null {
  const valor = request.cookies.get(COOKIE_JUGADOR)?.value;
  return esTokenValido(valor) ? valor : null;
}

export function fijarCookieJugador(
  request: NextRequest,
  respuesta: NextResponse,
  token: string
): void {
  const https =
    request.nextUrl.protocol === "https:" ||
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() === "https";
  respuesta.cookies.set(COOKIE_JUGADOR, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: https,
    path: "/api/game",
  });
}

/** Token de jugador de la cookie + límite por jugador (60 acciones / 10 s). */
export function tokenDe(request: NextRequest): string | NextResponse {
  const playerId = leerTokenCookie(request);
  if (!playerId) return error(401, "jugador_invalido");
  if (!permitir(`jugador:${playerId}`, 60, 10_000)) return error(429, "demasiadas_peticiones");
  return playerId;
}
