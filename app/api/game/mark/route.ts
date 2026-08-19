import { NextRequest, NextResponse } from "next/server";

import { marcarManual } from "@/lib/game/state";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const playerId = typeof body.playerId === "string" ? body.playerId : "";
  const cartonId = typeof body.cartonId === "number" ? body.cartonId : -1;
  const celda = typeof body.celda === "number" ? body.celda : -1;

  const resultado = marcarManual(playerId, cartonId, celda);
  if (!resultado.ok) {
    return NextResponse.json({ error: resultado.error }, { status: 409 });
  }

  return NextResponse.json({ celda: resultado.celda, marcada: true });
}
