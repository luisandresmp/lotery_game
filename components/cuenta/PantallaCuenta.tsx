"use client";

import Image from "next/image";
import { useState } from "react";

type Modo = "ingresar" | "registro";

const MENSAJES: Record<string, string> = {
  usuario_invalido: "El usuario debe tener de 3 a 20 letras, números, puntos o guiones bajos.",
  clave_invalida: "La contraseña debe tener al menos 8 caracteres.",
  usuario_duplicado: "Ese usuario ya existe. Probá con otro o entrá con tu contraseña.",
  credenciales_invalidas: "Usuario o contraseña incorrectos.",
  demasiados_intentos: "Demasiados intentos. Esperá unos minutos y volvé a probar.",
  demasiadas_peticiones: "Demasiados intentos. Esperá un minuto y volvé a probar.",
};

export default function PantallaCuenta({ onListo }: { onListo: () => void }) {
  const [modo, setModo] = useState<Modo>("ingresar");
  const [usuario, setUsuario] = useState("");
  const [clave, setClave] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar() {
    setEnviando(true);
    setError(null);
    try {
      const respuesta = await fetch(modo === "registro" ? "/api/cuenta/registro" : "/api/cuenta/ingresar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usuario: usuario.trim(), clave }),
      });
      if (respuesta.ok) {
        setClave("");
        onListo();
        return;
      }
      const datos = await respuesta.json().catch(() => ({}));
      setError(MENSAJES[datos.error as string] ?? "No se pudo entrar. Probá de nuevo.");
    } catch {
      setError("No hay conexión con el servidor.");
    } finally {
      setEnviando(false);
    }
  }

  const esRegistro = modo === "registro";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md rounded-2xl border-4 border-wood-dark bg-parchment p-6 shadow-xl">
        <div className="flex flex-col items-center gap-4 text-center">
          <Image src="/logo_loteria.png" alt="Lotería" width={1781} height={576} className="h-10 w-auto" />
          <h2 className="text-xl font-black text-ink">{esRegistro ? "Creá tu cuenta" : "Entrá a tu cuenta"}</h2>
          <p className="text-ink/80">
            {esRegistro
              ? "Con una cuenta tus créditos quedan guardados aunque cambies de navegador."
              : "Usá tu usuario y contraseña para seguir con tus créditos."}
          </p>
          <form
            className="flex w-full max-w-xs flex-col gap-3"
            onSubmit={(evento) => {
              evento.preventDefault();
              void enviar();
            }}
          >
            <label htmlFor="cuenta-usuario" className="sr-only">
              Usuario
            </label>
            <input
              id="cuenta-usuario"
              type="text"
              required
              minLength={3}
              maxLength={20}
              autoComplete="username"
              autoCapitalize="none"
              autoFocus
              value={usuario}
              onChange={(evento) => setUsuario(evento.target.value)}
              placeholder="Usuario"
              className="rounded-lg border-2 border-wood-dark bg-parchment px-4 py-2 text-center font-bold text-ink placeholder:text-ink/40 focus:outline-none focus:ring-2 focus:ring-acento"
            />
            <label htmlFor="cuenta-clave" className="sr-only">
              Contraseña
            </label>
            <input
              id="cuenta-clave"
              type="password"
              required
              minLength={esRegistro ? 8 : 1}
              maxLength={128}
              autoComplete={esRegistro ? "new-password" : "current-password"}
              value={clave}
              onChange={(evento) => setClave(evento.target.value)}
              placeholder="Contraseña"
              className="rounded-lg border-2 border-wood-dark bg-parchment px-4 py-2 text-center font-bold text-ink placeholder:text-ink/40 focus:outline-none focus:ring-2 focus:ring-acento"
            />
            {error && (
              <p role="alert" className="text-sm font-bold text-red-700">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={enviando}
              className="rounded-lg border-2 border-wood-dark bg-acento px-5 py-2 font-bold uppercase text-parchment shadow-md hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {enviando ? "Un momento…" : esRegistro ? "Crear cuenta" : "Entrar"}
            </button>
          </form>
          <button
            type="button"
            onClick={() => {
              setModo(esRegistro ? "ingresar" : "registro");
              setError(null);
            }}
            className="text-sm font-bold text-ink underline"
          >
            {esRegistro ? "Ya tengo cuenta" : "Es mi primera vez: crear cuenta"}
          </button>
        </div>
      </div>
    </div>
  );
}
