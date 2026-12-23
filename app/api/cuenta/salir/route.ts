import { NextRequest, NextResponse } from "next/server";

import { borrarCookies, leerTokenSesion } from "@/lib/cuentas/http";
import { cerrarSesion } from "@/lib/cuentas/servicio";
import { leerCuerpoSeguro } from "@/lib/game/http";

export async function POST(request: NextRequest) {
  const entrada = await leerCuerpoSeguro(request);
  if (!entrada.ok) return entrada.response;

  await cerrarSesion(leerTokenSesion(request));
  const respuesta = NextResponse.json({ ok: true });
  borrarCookies(request, respuesta);
  return respuesta;
}
