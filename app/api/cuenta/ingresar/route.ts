import { NextRequest, NextResponse } from "next/server";

import { fijarCookieSesion } from "@/lib/cuentas/http";
import { ingresar, normalizarUsuario } from "@/lib/cuentas/servicio";
import { leerCuerpoSeguro, permitir } from "@/lib/game/http";

export async function POST(request: NextRequest) {
  const entrada = await leerCuerpoSeguro(request, { maxPorMinuto: 10 });
  if (!entrada.ok) return entrada.response;

  // Además del límite por IP, un límite por cuenta frena probar claves desde muchas IPs.
  const usuario = normalizarUsuario(entrada.body.usuario);
  if (usuario && !permitir(`ingreso:${usuario}`, 10, 15 * 60_000)) {
    return NextResponse.json({ error: "demasiados_intentos" }, { status: 429 });
  }

  const resultado = await ingresar(entrada.body.usuario, entrada.body.clave);
  if (!resultado.ok) {
    return NextResponse.json({ error: resultado.error }, { status: 401 });
  }
  const respuesta = NextResponse.json(
    { usuario: resultado.usuario.usuario },
    { headers: { "Cache-Control": "no-store" } }
  );
  fijarCookieSesion(request, respuesta, resultado.token);
  return respuesta;
}
