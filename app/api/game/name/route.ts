import { NextRequest, NextResponse } from "next/server";

import { leerCuerpoSeguro, tokenDe } from "@/lib/game/http";
import { asignarNombre } from "@/lib/game/state";

export async function POST(request: NextRequest) {
  const entrada = await leerCuerpoSeguro(request);
  if (!entrada.ok) return entrada.response;
  const playerId = tokenDe(request);
  if (typeof playerId !== "string") return playerId;

  const nombre = typeof entrada.body.nombre === "string" ? entrada.body.nombre.slice(0, 200) : "";

  const resultado = asignarNombre(playerId, nombre);
  if (!resultado.ok) {
    return NextResponse.json({ error: "nombre_invalido" }, { status: 409 });
  }

  return NextResponse.json({ ok: true });
}
