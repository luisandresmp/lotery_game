import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Client } from "pg";

import { UsuarioDuplicadoError, type Almacen } from "@/lib/db/almacen";
import { AlmacenEnMemoria } from "@/lib/db/memoria";
import { AlmacenPostgres } from "@/lib/db/postgres";

/**
 * La misma batería corre contra el almacén en memoria y, si TEST_DATABASE_URL apunta a una
 * base Postgres descartable, también contra Postgres (crea y borra un esquema propio).
 */
function bateria(nombre: string, crear: () => Promise<Almacen>) {
  describe(`almacén: ${nombre}`, () => {
    let almacen: Almacen;
    beforeAll(async () => {
      almacen = await crear();
    });

    it("crea usuarios y no permite repetir el nombre de usuario", async () => {
      const u = await almacen.crearUsuario({ usuario: "ana", hashClave: "h" });
      expect(u.nombre).toBeNull();
      await expect(almacen.crearUsuario({ usuario: "ana", hashClave: "h2" })).rejects.toBeInstanceOf(
        UsuarioDuplicadoError
      );
      expect((await almacen.buscarUsuarioPorUsuario("ana"))?.id).toBe(u.id);
      expect((await almacen.buscarUsuarioPorId(u.id))?.usuario).toBe("ana");
      expect(await almacen.buscarUsuarioPorUsuario("nadie")).toBeNull();
    });

    it("guarda el nombre visible", async () => {
      const u = await almacen.crearUsuario({ usuario: "beto", hashClave: "h" });
      await almacen.actualizarNombre(u.id, "Beto");
      expect((await almacen.buscarUsuarioPorId(u.id))?.nombre).toBe("Beto");
    });

    it("las sesiones vencidas no sirven y se pueden borrar", async () => {
      const u = await almacen.crearUsuario({ usuario: "caro", hashClave: "h" });
      await almacen.crearSesion({ tokenHash: "viva", usuarioId: u.id, venceEn: new Date(Date.now() + 60_000) });
      await almacen.crearSesion({ tokenHash: "vencida", usuarioId: u.id, venceEn: new Date(Date.now() - 1) });
      expect((await almacen.buscarSesion("viva"))?.usuarioId).toBe(u.id);
      expect(await almacen.buscarSesion("vencida")).toBeNull();
      await almacen.borrarSesion("viva");
      expect(await almacen.buscarSesion("viva")).toBeNull();
    });

    it("el saldo es la suma del libro y no duplica la misma referencia", async () => {
      const u = await almacen.crearUsuario({ usuario: "dani", hashClave: "h" });
      expect(await almacen.saldo(u.id)).toBe(0);
      expect(await almacen.anotarMovimiento({ usuarioId: u.id, monto: 2, motivo: "regalo_bienvenida", referencia: u.id })).toBe(true);
      expect(await almacen.anotarMovimiento({ usuarioId: u.id, monto: 2, motivo: "regalo_bienvenida", referencia: u.id })).toBe(false);
      await almacen.anotarMovimiento({ usuarioId: u.id, monto: -1, motivo: "carton", referencia: "p1:3" });
      await almacen.anotarMovimiento({ usuarioId: u.id, monto: -1, motivo: "carton", referencia: "p1:4" });
      await almacen.anotarMovimiento({ usuarioId: u.id, monto: 5, motivo: "premio", referencia: "p1" });
      expect(await almacen.saldo(u.id)).toBe(5);
      const movimientos = await almacen.movimientos(u.id);
      expect(movimientos.map((m) => m.motivo)).toEqual(["premio", "carton", "carton", "regalo_bienvenida"]);
      expect((await almacen.movimientos(u.id, 2)).length).toBe(2);
    });
  });
}

bateria("memoria", async () => new AlmacenEnMemoria());

const urlPrueba = process.env.TEST_DATABASE_URL;
const esquemaPrueba = `prueba_${process.pid}_${Date.now()}`;
let almacenPg: AlmacenPostgres | null = null;

describe.skipIf(!urlPrueba)("postgres", () => {
  bateria("postgres", async () => {
    const admin = new Client({ connectionString: urlPrueba });
    await admin.connect();
    await admin.query(`CREATE SCHEMA ${esquemaPrueba}`);
    await admin.end();
    almacenPg = new AlmacenPostgres({ connectionString: urlPrueba, options: `-c search_path=${esquemaPrueba}` });
    return almacenPg;
  });

  afterAll(async () => {
    await almacenPg?.cerrar();
    const admin = new Client({ connectionString: urlPrueba });
    await admin.connect();
    await admin.query(`DROP SCHEMA IF EXISTS ${esquemaPrueba} CASCADE`);
    await admin.end();
  });
});
