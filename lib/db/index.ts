import type { PoolConfig } from "pg";

import type { Almacen } from "./almacen";
import { AlmacenEnMemoria } from "./memoria";
import { AlmacenPostgres } from "./postgres";

declare global {
  // eslint-disable-next-line no-var
  var __loteriaAlmacen: Almacen | undefined;
}

/**
 * TLS: con DATABASE_CA_CERT (el certificado raíz en PEM, como el que Supabase deja descargar
 * en Database settings) la conexión se cifra y además verifica al servidor. Como node-postgres
 * deja que los parámetros SSL de la URL pisen los de la configuración, en ese caso se quitan de
 * la URL. Sin certificado, decide la propia URL (por ejemplo `?sslmode=require`).
 */
export function configuracionPostgres(url: string, ca: string | undefined): PoolConfig {
  if (!ca?.trim()) return { connectionString: url };
  const limpia = new URL(url);
  for (const parametro of ["sslmode", "sslrootcert", "sslcert", "sslkey", "ssl"]) {
    limpia.searchParams.delete(parametro);
  }
  return {
    connectionString: limpia.toString(),
    // Render guarda las variables en una línea: se aceptan saltos escritos como \n.
    ssl: { ca: ca.replace(/\\n/g, "\n"), rejectUnauthorized: true },
  };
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
      globalThis.__loteriaAlmacen = new AlmacenPostgres(configuracionPostgres(url, process.env.DATABASE_CA_CERT));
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
