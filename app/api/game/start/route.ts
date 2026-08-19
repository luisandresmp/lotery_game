import { NextResponse } from "next/server";

import { iniciarSorteo } from "@/lib/game/state";

export async function POST() {
  const resultado = iniciarSorteo();
  if (!resultado.ok) {
    return NextResponse.json({ error: resultado.error }, { status: 409 });
  }

  return NextResponse.json({ ok: true });
}
