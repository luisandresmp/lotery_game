import type { NuevoMovimiento } from "@/lib/db/almacen";
import { obtenerAlmacen } from "@/lib/db";

declare global {
  // eslint-disable-next-line no-var
  var __loteriaAnotacionesPendientes: Set<Promise<void>> | undefined;
}
const pendientes: Set<Promise<void>> = globalThis.__loteriaAnotacionesPendientes ?? new Set();
globalThis.__loteriaAnotacionesPendientes = pendientes;

/**
 * Anota un movimiento de créditos en el libro sin frenar el juego: la sala sigue siendo
 * síncrona y en memoria, y el libro es el registro que sobrevive a un reinicio. Un error se
 * registra en el log; la referencia única hace que reintentar no duplique nada.
 */
export function anotar(movimiento: NuevoMovimiento): void {
  if (movimiento.monto === 0) return;
  const promesa: Promise<void> = obtenerAlmacen()
    .anotarMovimiento(movimiento)
    .then(() => undefined)
    .catch((error: unknown) => {
      console.error("[libro] no se pudo anotar", movimiento, error);
    })
    .finally(() => {
      pendientes.delete(promesa);
    });
  pendientes.add(promesa);
}

/** Espera a que terminen las anotaciones en curso (antes de leer un saldo de la base). */
export async function esperarAnotaciones(): Promise<void> {
  while (pendientes.size > 0) {
    await Promise.all(Array.from(pendientes));
  }
}
