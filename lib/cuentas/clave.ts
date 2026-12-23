import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

// scrypt de Node (sin dependencias). N=2^15, r=8, p=1 ≈ 32 MB de memoria por hash.
const PARAMETROS = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const LARGO_CLAVE = 64;

function derivar(clave: string, sal: Buffer): Promise<Buffer> {
  return new Promise((resolver, rechazar) => {
    scrypt(clave.normalize("NFKC"), sal, LARGO_CLAVE, PARAMETROS, (error, derivada) => {
      if (error) rechazar(error);
      else resolver(derivada);
    });
  });
}

/** Devuelve `scrypt$<sal base64>$<hash base64>`. */
export async function hashearClave(clave: string): Promise<string> {
  const sal = randomBytes(16);
  const derivada = await derivar(clave, sal);
  return `scrypt$${sal.toString("base64")}$${derivada.toString("base64")}`;
}

export async function verificarClave(clave: string, guardado: string): Promise<boolean> {
  const partes = guardado.split("$");
  if (partes.length !== 3 || partes[0] !== "scrypt") return false;
  const sal = Buffer.from(partes[1], "base64");
  const esperado = Buffer.from(partes[2], "base64");
  if (esperado.length !== LARGO_CLAVE) return false;
  const derivada = await derivar(clave, sal);
  return timingSafeEqual(derivada, esperado);
}

/** Hash fijo para comparar cuando el usuario no existe, así la respuesta tarda lo mismo. */
let hashSenuelo: Promise<string> | null = null;
export function obtenerHashSenuelo(): Promise<string> {
  hashSenuelo ??= hashearClave(randomBytes(16).toString("hex"));
  return hashSenuelo;
}
