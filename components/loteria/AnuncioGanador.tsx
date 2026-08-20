import type { Ganador } from "@/lib/game/types";

const CONFETI = ["🎉", "🎊", "⭐", "🎉", "🎊", "⭐", "🎉", "🎊"];

export default function AnuncioGanador({
  ganadores,
  playerId,
  onJugarDeNuevo,
}: {
  ganadores: Ganador[];
  playerId: string | null;
  onJugarDeNuevo: () => void;
}) {
  const gano = ganadores.some((ganador) => ganador.jugadorId === playerId);
  const mensaje =
    ganadores.length === 0
      ? "Se acabaron las fichas sin que nadie completara un cartón."
      : gano
        ? "¡Ganaste!"
        : "Otro jugador completó su cartón.";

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
      <div className="animate-pop-in w-full max-w-sm rounded-lg border-4 border-wood-dark bg-parchment p-6 text-center shadow-xl">
        <p className="text-lg font-black text-ink">
          {gano && <span aria-hidden="true">🏆 </span>}
          {mensaje}
        </p>
        <button
          type="button"
          onClick={onJugarDeNuevo}
          className="mt-4 rounded-md border-2 border-wood-dark bg-acento px-4 py-2 font-bold uppercase text-parchment hover:brightness-110"
        >
          Jugar de nuevo
        </button>
      </div>
    </div>
  );
}
