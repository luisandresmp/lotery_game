import { NextRequest, NextResponse } from "next/server";

import { pagosRealesActivos } from "@/lib/config";
import { leerTokenSesion } from "@/lib/cuentas/http";
import { usuarioDeSesion } from "@/lib/cuentas/servicio";
import { obtenerAlmacen } from "@/lib/db";
import { esperarAnotaciones } from "@/lib/game/libro";

export const dynamic = "force-dynamic";

/** Datos de la cuenta y últimos movimientos del libro. */
export async function GET(request: NextRequest) {
  const usuario = await usuarioDeSesion(leerTokenSesion(request));
  if (!usuario) {
    return NextResponse.json({ error: "sesion_requerida" }, { status: 401 });
  }
  await esperarAnotaciones();
  const almacen = obtenerAlmacen();
  const [saldo, movimientos] = await Promise.all([
    almacen.saldo(usuario.id),
    almacen.movimientos(usuario.id, 20),
  ]);
  return NextResponse.json(
    {
      usuario: usuario.usuario,
      nombre: usuario.nombre,
      saldoEnLibro: saldo,
      pagosReales: pagosRealesActivos(),
      movimientos: movimientos.map((m) => ({
        monto: m.monto,
        motivo: m.motivo,
        fecha: m.creadoEn.toISOString(),
      })),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
