import { NextRequest, NextResponse } from "next/server";

import { asignarNombre } from "@/lib/game/state";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const playerId = typeof body.playerId === "string" ? body.playerId : "";
  const nombre = typeof body.nombre === "string" ? body.nombre : "";

  const resultado = asignarNombre(playerId, nombre);
  if (!resultado.ok) {
    return NextResponse.json({ error: "nombre_invalido" }, { status: 409 });
  }

  return NextResponse.json({ ok: true });
}
