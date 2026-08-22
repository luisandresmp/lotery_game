import type { JugadorSala } from "@/lib/game/types";

export default function ListaJugadores({ jugadores }: { jugadores: JugadorSala[] }) {
  return (
    <aside
      aria-label="Jugadores en la sala"
      className="flex w-full flex-col gap-2 rounded-2xl border-4 border-wood-dark bg-parchment/90 p-4 shadow-xl backdrop-blur-sm lg:w-56"
    >
      <h2 className="text-sm font-black uppercase tracking-wide text-wood-dark">
        Jugando ahora ({jugadores.length})
      </h2>
      {jugadores.length === 0 ? (
        <p className="text-sm text-ink/60">Todavía no hay nadie más en la sala.</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {jugadores.map((jugador) => (
            <li
              key={jugador.id}
              className="flex items-center justify-between gap-2 rounded-md border border-wood-dark/30 bg-parchment px-2 py-1 text-sm"
            >
              <span className="truncate font-semibold text-ink">{jugador.nombre}</span>
              <span className="flex items-center gap-1">
                <span className="whitespace-nowrap rounded-full bg-wood px-2 py-0.5 text-xs font-bold text-parchment">
                  {jugador.cantidadCartones} 🎴
                </span>
                {jugador.cantidadCartones > 0 && (
                  <span
                    className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-bold ${
                      jugador.listo
                        ? "bg-casa-green text-parchment"
                        : "bg-wood-dark/20 text-wood-dark"
                    }`}
                  >
                    {jugador.listo ? "✓ Listo" : "Esperando…"}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
