import { describe, expect, it } from "vitest";

import { hashearClave, verificarClave } from "@/lib/cuentas/clave";

describe("hash de contraseñas", () => {
  it("verifica la clave correcta y rechaza otra", async () => {
    const hash = await hashearClave("unaClaveLarga");
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(hash).not.toContain("unaClaveLarga");
    expect(await verificarClave("unaClaveLarga", hash)).toBe(true);
    expect(await verificarClave("otraClaveLarga", hash)).toBe(false);
  });

  it("usa una sal distinta cada vez", async () => {
    expect(await hashearClave("igual1234")).not.toBe(await hashearClave("igual1234"));
  });

  it("rechaza un hash mal formado sin lanzar", async () => {
    expect(await verificarClave("x", "basura")).toBe(false);
    expect(await verificarClave("x", "scrypt$AAAA$AAAA")).toBe(false);
  });
});
