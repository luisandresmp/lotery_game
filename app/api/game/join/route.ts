import { NextRequest, NextResponse } from "next/server";

import { leerTokenSesion } from "@/lib/cuentas/http";
import { usuarioDeSesion } from "@/lib/cuentas/servicio";
import { obtenerAlmacen } from "@/lib/db";
import { cartones } from "@/lib/game/cartones";
import { fijarCookieJugador, leerCuerpoSeguro } from "@/lib/game/http";
import { esperarAnotaciones } from "@/lib/game/libro";
import { obtenerJugadorDeUsuario, obtenerPartida, unirseJugador } from "@/lib/game/state";

export async function POST(request: NextRequest) {
  // /join crea jugadores: límite por IP más estricto que el resto de rutas.
  const entrada = await leerCuerpoSeguro(request, { maxPorMinuto: 20 });
  if (!entrada.ok) return entrada.response;

  // Desde que hay cuentas, solo entra a la sala quien inició sesión.
  const usuario = await usuarioDeSesion(leerTokenSesion(request));
  if (!usuario) {
    return NextResponse.json({ error: "sesion_requerida" }, { status: 401 });
  }

  let saldo = 0;
  if (!obtenerJugadorDeUsuario(usuario.id)) {
    // El saldo de la base tiene que incluir lo último que se anotó antes de leerlo.
    await esperarAnotaciones();
    saldo = await obtenerAlmacen().saldo(usuario.id);
  }
  const jugador = unirseJugador({ usuarioId: usuario.id, nombre: usuario.nombre, saldo });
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
