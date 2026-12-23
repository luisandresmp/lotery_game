import { NextRequest, NextResponse } from "next/server";

import { fijarCookieSesion } from "@/lib/cuentas/http";
import { registrar } from "@/lib/cuentas/servicio";
import { leerCuerpoSeguro } from "@/lib/game/http";

export async function POST(request: NextRequest) {
  const entrada = await leerCuerpoSeguro(request, { maxPorMinuto: 10 });
  if (!entrada.ok) return entrada.response;

  const resultado = await registrar(entrada.body.usuario, entrada.body.clave);
  if (!resultado.ok) {
    const status = resultado.error === "usuario_duplicado" ? 409 : 400;
    return NextResponse.json({ error: resultado.error }, { status });
  }
  const respuesta = NextResponse.json(
    { usuario: resultado.usuario.usuario },
    { headers: { "Cache-Control": "no-store" } }
  );
  fijarCookieSesion(request, respuesta, resultado.token);
  return respuesta;
}
