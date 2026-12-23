import { NextRequest, NextResponse } from "next/server";

import { leerCuerpoSeguro, tokenDe } from "@/lib/game/http";
import { obtenerPartida, reiniciarPartida } from "@/lib/game/state";

export async function POST(request: NextRequest) {
  const entrada = await leerCuerpoSeguro(request);
  if (!entrada.ok) return entrada.response;
  // Antes no exigía identidad: cualquiera, sin ser jugador, podía reiniciar la sala.
  const playerId = tokenDe(request);
  if (typeof playerId !== "string") return playerId;

  const resultado = reiniciarPartida(playerId);
  if (!resultado.ok) {
    return NextResponse.json({ error: resultado.error }, { status: 409 });
  }

  return NextResponse.json({ partidaEstado: obtenerPartida().estado });
}
