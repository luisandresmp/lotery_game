import { NextRequest, NextResponse } from "next/server";

import { leerCuerpoSeguro, tokenDe } from "@/lib/game/http";
import { marcarListo } from "@/lib/game/state";

export async function POST(request: NextRequest) {
  const entrada = await leerCuerpoSeguro(request);
  if (!entrada.ok) return entrada.response;
  const playerId = tokenDe(request);
  if (typeof playerId !== "string") return playerId;

  const listo = entrada.body.listo !== false;

  const resultado = marcarListo(playerId, listo);
  if (!resultado.ok) {
    return NextResponse.json({ error: resultado.error }, { status: 409 });
  }

  return NextResponse.json({
    listo: resultado.listo,
    listos: resultado.listos,
    totalParticipantes: resultado.totalParticipantes,
  });
}
