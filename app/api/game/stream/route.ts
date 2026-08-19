import { NextRequest } from "next/server";

import { liberarConexion, registrarConexion } from "@/lib/game/broadcast";
import { estadoInicialParaJugador, marcarConectado } from "@/lib/game/state";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const playerId = request.nextUrl.searchParams.get("playerId");
  if (!playerId) {
    return new Response("playerId requerido", { status: 400 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      const enviar = (evento: string, datos: unknown) => {
        controller.enqueue(
          encoder.encode(`event: ${evento}\ndata: ${JSON.stringify(datos)}\n\n`)
        );
      };

      registrarConexion(playerId, enviar);
      marcarConectado(playerId, true);
      enviar("estado_inicial", estadoInicialParaJugador(playerId));

      request.signal.addEventListener("abort", () => {
        liberarConexion(playerId);
        marcarConectado(playerId, false);
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
