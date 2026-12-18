"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

import { reproducirDerrota, reproducirVictoria } from "@/lib/audio/jingles";
import { fraseAbueloAleatoria } from "@/lib/game/frasesAbuelo";
import { anuncioQuienGano } from "@/lib/game/ganadores";
import type { Ganador } from "@/lib/game/types";

const CONFETI = ["🎉", "🎊", "⭐", "🎉", "🎊", "⭐", "🎉", "🎊"];

export default function AnuncioGanador({
  ganadores,
  premioPorGanador,
  playerId,
  onJugarDeNuevo,
  onSalir,
}: {
  ganadores: Ganador[];
  premioPorGanador: number;
  playerId: string | null;
  onJugarDeNuevo: () => void;
  onSalir: () => void;
}) {
  const [frase] = useState(fraseAbueloAleatoria);
  const gano = ganadores.some((ganador) => ganador.jugadorId === playerId);

  useEffect(() => {
    if (gano) {
      reproducirVictoria();
    } else {
      reproducirDerrota();
    }
  }, [gano]);

  const cantidadGanadores = new Set(ganadores.map((g) => g.jugadorId)).size;
  const mensaje = gano ? "¡Ganaste!" : "No te tocó ganar esta vez.";
  const quienGano = gano ? null : anuncioQuienGano(ganadores);
  const mensajePremio =
    gano && premioPorGanador > 0
      ? cantidadGanadores > 1
        ? `Empataron ${cantidadGanadores} jugadores — te tocaron ${premioPorGanador} créditos.`
        : `Te llevaste ${premioPorGanador} créditos.`
      : null;

  return (
    <div
      role="alert"
      className="fixed inset-0 flex items-center justify-center overflow-hidden bg-black/50 p-4"
    >
      {gano &&
        CONFETI.map((emoji, i) => (
          <span
            key={i}
            aria-hidden="true"
            className="animate-confetti-fall absolute top-0 text-3xl"
            style={{ left: `${10 + i * 11}%`, animationDelay: `${i * 0.12}s` }}
          >
            {emoji}
          </span>
        ))}
      <div className="animate-pop-in flex w-full max-w-sm flex-col items-center gap-3 rounded-lg border-4 border-wood-dark bg-parchment p-6 text-center shadow-xl">
        <Image
          src={gano ? "/familia_gana.png" : "/abuelo_pierde.png"}
          alt=""
          aria-hidden="true"
          width={gano ? 317 : 271}
          height={gano ? 273 : 299}
          className="h-32 w-auto"
        />
        <p className="text-lg font-black text-ink">
          {gano && <span aria-hidden="true">🏆 </span>}
          {mensaje}
        </p>
        {quienGano && (
          <p className="font-bold text-ink">
            <span aria-hidden="true">🏆 </span>
            {quienGano}
          </p>
        )}
        {mensajePremio && <p className="font-bold text-casa-green">{mensajePremio}</p>}
        {!gano && <p className="max-w-xs italic text-ink/80">&ldquo;{frase}&rdquo;</p>}
        <div className="mt-1 flex gap-2">
          <button
            type="button"
            onClick={onJugarDeNuevo}
            className="rounded-md border-2 border-wood-dark bg-acento px-4 py-2 font-bold uppercase text-parchment hover:brightness-110"
          >
            Jugar de nuevo
          </button>
          <button
            type="button"
            onClick={onSalir}
            className="rounded-md border-2 border-wood-dark bg-parchment-dark px-4 py-2 font-bold uppercase text-ink hover:brightness-95"
          >
            Salir
          </button>
        </div>
      </div>
    </div>
  );
}
