import { NextRequest, NextResponse } from "next/server";

import { cartones } from "@/lib/game/cartones";
import { fijarCookieJugador, leerCuerpoSeguro, leerTokenCookie } from "@/lib/game/http";
import { obtenerPartida, unirseJugador } from "@/lib/game/state";

export async function POST(request: NextRequest) {
  // /join crea jugadores: límite por IP más estricto que el resto de rutas.
  const entrada = await leerCuerpoSeguro(request, { maxPorMinuto: 20 });
  if (!entrada.ok) return entrada.response;

  const jugador = unirseJugador(leerTokenCookie(request));
  if (!jugador) {
    return NextResponse.json({ error: "sala_llena" }, { status: 503 });
  }

  const respuesta = NextResponse.json(
    {
      publicId: jugador.publicId,
      nombre: jugador.nombre,
      creditos: jugador.creditos,
      cartonesDisponibles: cartones.map((carton) => carton.id),
      partidaEstado: obtenerPartida().estado,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
  fijarCookieJugador(request, respuesta, jugador.id);
  return respuesta;
}
