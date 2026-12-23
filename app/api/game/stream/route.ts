import { NextRequest } from "next/server";

import { hayCupoDeConexion, liberarConexion, registrarConexion } from "@/lib/game/broadcast";
import { ipDe, leerTokenCookie, origenValido, permitir } from "@/lib/game/http";
import { estadoInicialParaJugador, marcarConectado, obtenerJugador } from "@/lib/game/state";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const LATIDO_MS = 25_000;

export async function GET(request: NextRequest) {
  if (!origenValido(request)) {
    return new Response("origen invalido", { status: 403 });
  }
  if (!permitir(`stream:${ipDe(request)}`, 30, 60_000)) {
    return new Response("demasiadas peticiones", { status: 429 });
  }
  const playerId = leerTokenCookie(request);
  if (!playerId) {
    return new Response("playerId invalido", { status: 401 });
  }
  // Ya no se crean jugadores desde el stream: hay que haber pasado por /join.
  const jugador = obtenerJugador(playerId);
  if (!jugador) {
    return new Response("jugador desconocido", { status: 401 });
  }
  if (!hayCupoDeConexion(playerId)) {
    return new Response("sala llena", { status: 503 });
  }

  const encoder = new TextEncoder();
  let latido: ReturnType<typeof setInterval> | null = null;
  let cerrado = false;

  const stream = new ReadableStream({
    start(controller) {
      const cerrar = () => {
        if (cerrado) return;
        cerrado = true;
        if (latido) clearInterval(latido);
        try {
          controller.close();
        } catch {
          // ya cerrado
        }
      };
      const enviar = (evento: string, datos: unknown) => {
        if (cerrado) throw new Error("stream cerrado");
        controller.enqueue(
          encoder.encode(`event: ${evento}\ndata: ${JSON.stringify(datos)}\n\n`)
        );
      };

      registrarConexion(playerId, enviar, cerrar);
      marcarConectado(playerId, true);
      enviar("estado_inicial", estadoInicialParaJugador(jugador));

      // Los comentarios SSE mantienen viva la conexión frente a proxies con timeout de inactividad.
      latido = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(": ping\n\n"));
        } catch {
          cerrar();
        }
      }, LATIDO_MS);

      request.signal.addEventListener("abort", () => {
        // Si otra pestaña/recarga ya reemplazó esta conexión, el jugador sigue conectado.
        if (liberarConexion(playerId, enviar)) {
          marcarConectado(playerId, false);
        }
        cerrar();
      });
    },
    cancel() {
      cerrado = true;
      if (latido) clearInterval(latido);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
