import { NextRequest, NextResponse } from "next/server";

import { marcarListo } from "@/lib/game/state";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const playerId = typeof body.playerId === "string" ? body.playerId : "";
  const listo = body.listo !== false;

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
