"use client";

import Image from "next/image";
import { useState } from "react";

export default function PantallaBienvenida({
  cargando,
  onContinuar,
}: {
  cargando: boolean;
  onContinuar: (nombre: string) => void;
}) {
  const [nombre, setNombre] = useState("");

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <Image
        src="/ninio_bienvenida.png"
        alt=""
        aria-hidden="true"
        width={187}
        height={255}
        priority
        className="h-40 w-auto"
      />
      <h2 className="text-xl font-black text-ink">¡Bienvenido a la Lotería!</h2>
      <p className="text-ink/80">
        Antes de jugar, decinos cómo te llamás para que los demás jugadores de la sala sepan
        quién eres.
      </p>
      <form
        className="flex w-full max-w-xs flex-col gap-3"
        onSubmit={(evento) => {
          evento.preventDefault();
          const nombreLimpio = nombre.trim();
          if (nombreLimpio) {
            onContinuar(nombreLimpio);
          }
        }}
      >
        <label htmlFor="nombre-jugador" className="sr-only">
          Tu nombre
        </label>
        <input
          id="nombre-jugador"
          type="text"
          required
          maxLength={20}
          autoFocus
          value={nombre}
          onChange={(evento) => setNombre(evento.target.value)}
          placeholder="Ej. María"
          className="rounded-lg border-2 border-wood-dark bg-parchment px-4 py-2 text-center font-bold text-ink placeholder:text-ink/40 focus:outline-none focus:ring-2 focus:ring-acento"
        />
        <button
          type="submit"
          disabled={cargando || nombre.trim().length === 0}
          className="rounded-lg border-2 border-wood-dark bg-acento px-5 py-2 font-bold uppercase text-parchment shadow-md hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {cargando ? "Un momento…" : "Empezar"}
        </button>
      </form>
    </div>
  );
}
