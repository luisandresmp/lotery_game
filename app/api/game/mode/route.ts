import { NextRequest, NextResponse } from "next/server";

import { leerCuerpoSeguro, tokenDe } from "@/lib/game/http";
import { cambiarModo } from "@/lib/game/state";
import type { Modo } from "@/lib/game/types";

export async function POST(request: NextRequest) {
  const entrada = await leerCuerpoSeguro(request);
  if (!entrada.ok) return entrada.response;
  const playerId = tokenDe(request);
  if (typeof playerId !== "string") return playerId;

  const modo: Modo = entrada.body.modo === "automatico" ? "automatico" : "manual";

  const resultado = cambiarModo(playerId, modo);
  if (!resultado.ok) {
    return NextResponse.json({ error: resultado.error }, { status: 409 });
  }

  return NextResponse.json({ modo });
}
