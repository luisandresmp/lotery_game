import { NextRequest, NextResponse } from "next/server";

import { cartones } from "@/lib/game/cartones";
import { obtenerPartida, unirseJugador } from "@/lib/game/state";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const playerId = typeof body.playerId === "string" ? body.playerId : null;

  const jugador = unirseJugador(playerId);

  return NextResponse.json({
    playerId: jugador.id,
    nombre: jugador.nombre,
    creditos: jugador.creditos,
    cartonesDisponibles: cartones.map((carton) => carton.id),
    partidaEstado: obtenerPartida().estado,
  });
}
