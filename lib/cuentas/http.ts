import type { NextRequest, NextResponse } from "next/server";

import { COOKIE_JUGADOR } from "@/lib/game/http";

import { DURACION_SESION_MS } from "./servicio";

export const COOKIE_SESION = "lot_sid";
const TOKEN_REGEX = /^[A-Za-z0-9_-]{43}$/;

function esHttps(request: NextRequest): boolean {
  return (
    request.nextUrl.protocol === "https:" ||
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() === "https"
  );
}

export function leerTokenSesion(request: NextRequest): string | null {
  const valor = request.cookies.get(COOKIE_SESION)?.value;
  return valor && TOKEN_REGEX.test(valor) ? valor : null;
}

export function fijarCookieSesion(request: NextRequest, respuesta: NextResponse, token: string): void {
  respuesta.cookies.set(COOKIE_SESION, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: esHttps(request),
    path: "/api",
    maxAge: Math.floor(DURACION_SESION_MS / 1000),
  });
}

/** Al salir se borran la sesión y el secreto de jugador de la sala. */
export function borrarCookies(request: NextRequest, respuesta: NextResponse): void {
  const base = { httpOnly: true, sameSite: "strict" as const, secure: esHttps(request), maxAge: 0 };
  respuesta.cookies.set(COOKIE_SESION, "", { ...base, path: "/api" });
  respuesta.cookies.set(COOKIE_JUGADOR, "", { ...base, path: "/api/game" });
}
