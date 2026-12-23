import { NextRequest, NextResponse } from "next/server";

import { esEnteroEnRango, leerCuerpoSeguro, tokenDe } from "@/lib/game/http";
import { marcarManual } from "@/lib/game/state";

export async function POST(request: NextRequest) {
  const entrada = await leerCuerpoSeguro(request);
  if (!entrada.ok) return entrada.response;
  const playerId = tokenDe(request);
  if (typeof playerId !== "string") return playerId;

  const { cartonId, celda } = entrada.body;
  if (!esEnteroEnRango(cartonId, 0, 1000) || !esEnteroEnRango(celda, 0, 1000)) {
    return NextResponse.json({ error: "carton_invalido" }, { status: 400 });
  }

  const resultado = marcarManual(playerId, cartonId, celda);
  if (!resultado.ok) {
    return NextResponse.json({ error: resultado.error }, { status: 409 });
  }

  return NextResponse.json({ celda: resultado.celda, marcada: true });
}
