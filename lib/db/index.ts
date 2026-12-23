import type { Almacen } from "./almacen";
import { AlmacenEnMemoria } from "./memoria";
import { AlmacenPostgres } from "./postgres";

declare global {
  // eslint-disable-next-line no-var
  var __loteriaAlmacen: Almacen | undefined;
}

/**
 * Con DATABASE_URL usa Postgres; sin ella, un almacén en memoria (se pierde al reiniciar, como
 * el juego antes de tener base). Anclado a globalThis por el mismo motivo que el estado de la
 * sala (ver lib/game/state.ts).
 */
export function obtenerAlmacen(): Almacen {
  if (!globalThis.__loteriaAlmacen) {
    const url = process.env.DATABASE_URL;
    if (url) {
      // TLS lo decide la propia URL (por ejemplo `?sslmode=require` en Neon); la URL interna de
      // Render Postgres no lo necesita.
      globalThis.__loteriaAlmacen = new AlmacenPostgres({ connectionString: url });
    } else {
      if (process.env.NODE_ENV === "production") {
        console.warn("[db] Sin DATABASE_URL: cuentas y saldos se guardan solo en memoria.");
      }
      globalThis.__loteriaAlmacen = new AlmacenEnMemoria();
    }
  }
  return globalThis.__loteriaAlmacen;
}

/** Solo para pruebas. */
export function fijarAlmacen(almacen: Almacen | undefined): void {
  globalThis.__loteriaAlmacen = almacen;
}
