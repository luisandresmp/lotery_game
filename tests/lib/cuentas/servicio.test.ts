import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { cerrarSesion, ingresar, registrar, usuarioDeSesion } from "@/lib/cuentas/servicio";
import { fijarAlmacen, obtenerAlmacen } from "@/lib/db";
import { AlmacenEnMemoria } from "@/lib/db/memoria";

describe("cuentas", () => {
  beforeEach(() => {
    fijarAlmacen(new AlmacenEnMemoria());
    delete process.env.PAGOS_REALES;
  });
  afterEach(() => {
    fijarAlmacen(undefined);
    delete process.env.PAGOS_REALES;
  });

  it("registra, regala 2 créditos de prueba y abre sesión", async () => {
    const r = await registrar("  Ana.Perez ", "claveSegura1");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.usuario.usuario).toBe("ana.perez");
    expect(await obtenerAlmacen().saldo(r.usuario.id)).toBe(2);
    expect((await usuarioDeSesion(r.token))?.id).toBe(r.usuario.id);
  });

  it("con pagos reales activos no regala créditos", async () => {
    process.env.PAGOS_REALES = "true";
    const r = await registrar("beto", "claveSegura1");
    expect(r.ok && (await obtenerAlmacen().saldo(r.usuario.id))).toBe(0);
  });

  it("valida usuario y contraseña al registrar", async () => {
    expect(await registrar("a", "claveSegura1")).toEqual({ ok: false, error: "usuario_invalido" });
    expect(await registrar("con espacio", "claveSegura1")).toEqual({ ok: false, error: "usuario_invalido" });
    expect(await registrar("carla", "corta")).toEqual({ ok: false, error: "clave_invalida" });
    expect(await registrar("carla", 12345678)).toEqual({ ok: false, error: "clave_invalida" });
    await registrar("carla", "claveSegura1");
    expect(await registrar("CARLA", "otraClave99")).toEqual({ ok: false, error: "usuario_duplicado" });
  });

  it("ingresa con la clave correcta y rechaza la incorrecta o un usuario inexistente", async () => {
    await registrar("dani", "claveSegura1");
    const ok = await ingresar("Dani", "claveSegura1");
    expect(ok.ok).toBe(true);
    expect(await ingresar("dani", "claveMala123")).toEqual({ ok: false, error: "credenciales_invalidas" });
    expect(await ingresar("nadie", "claveSegura1")).toEqual({ ok: false, error: "credenciales_invalidas" });
  });

  it("cerrar sesión invalida el token", async () => {
    const r = await registrar("eli", "claveSegura1");
    if (!r.ok) throw new Error("no registró");
    await cerrarSesion(r.token);
    expect(await usuarioDeSesion(r.token)).toBeNull();
    expect(await usuarioDeSesion(null)).toBeNull();
    expect(await usuarioDeSesion("inventado")).toBeNull();
  });
});
