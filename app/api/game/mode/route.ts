import { NextRequest, NextResponse } from "next/server";

import { cambiarModo } from "@/lib/game/state";
import type { Modo } from "@/lib/game/types";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const playerId = typeof body.playerId === "string" ? body.playerId : "";
  const modo: Modo = body.modo === "automatico" ? "automatico" : "manual";

  cambiarModo(playerId, modo);

  return NextResponse.json({ modo });
}
