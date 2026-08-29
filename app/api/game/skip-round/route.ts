import { NextRequest, NextResponse } from "next/server";

import { saltarRonda } from "@/lib/game/state";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const playerId = typeof body.playerId === "string" ? body.playerId : "";
  const salta = body.salta !== false;

  const resultado = saltarRonda(playerId, salta);
  if (!resultado.ok) {
    return NextResponse.json({ error: resultado.error }, { status: 409 });
  }

  return NextResponse.json({ saltaRonda: resultado.saltaRonda });
}
