import { NextResponse } from "next/server";

import { obtenerPartida, reiniciarPartida } from "@/lib/game/state";

export async function POST() {
  const resultado = reiniciarPartida();
  if (!resultado.ok) {
    return NextResponse.json({ error: resultado.error }, { status: 409 });
  }

  return NextResponse.json({ partidaEstado: obtenerPartida().estado });
}
