import { NextRequest, NextResponse } from "next/server";

import { seleccionarCarton } from "@/lib/game/state";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const playerId = typeof body.playerId === "string" ? body.playerId : "";
  const cartonId = typeof body.cartonId === "number" ? body.cartonId : -1;
  const accion = body.accion === "deseleccionar" ? "deseleccionar" : "seleccionar";

  const resultado = seleccionarCarton(playerId, cartonId, accion);
  if (!resultado.ok) {
    return NextResponse.json({ error: resultado.error }, { status: 409 });
  }

  return NextResponse.json({
    creditos: resultado.jugador.creditos,
    cartonesSeleccionados: resultado.jugador.cartones.map((c) => c.cartonId),
  });
}
