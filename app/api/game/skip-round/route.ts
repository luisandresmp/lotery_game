import { NextRequest, NextResponse } from "next/server";

import { leerCuerpoSeguro, tokenDe } from "@/lib/game/http";
import { saltarRonda } from "@/lib/game/state";

export async function POST(request: NextRequest) {
  const entrada = await leerCuerpoSeguro(request);
  if (!entrada.ok) return entrada.response;
  const playerId = tokenDe(request);
  if (typeof playerId !== "string") return playerId;

  const salta = entrada.body.salta !== false;

  const resultado = saltarRonda(playerId, salta);
  if (!resultado.ok) {
    return NextResponse.json({ error: resultado.error }, { status: 409 });
  }

  return NextResponse.json({ saltaRonda: resultado.saltaRonda });
}
