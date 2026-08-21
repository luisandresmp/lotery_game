import { figuras } from "@/lib/game/figuras";

function figuraPorId(figuraId: string) {
  return figuras.find((figura) => figura.id === figuraId);
}

export default function MesaSuperior({ figurasCantadas }: { figurasCantadas: string[] }) {
  if (figurasCantadas.length === 0) {
    return null;
  }

  const ultimaFiguraId = figurasCantadas[figurasCantadas.length - 1];

  return (
    <section aria-label="Mesa superior: fichas ya cantadas" className="w-full">
      <h2 className="text-sm font-bold uppercase tracking-wide text-wood-dark">
        Fichas cantadas ({figurasCantadas.length})
      </h2>
      <ul className="mt-2 flex flex-wrap gap-2">
        {figurasCantadas.map((figuraId) => {
          const figura = figuraPorId(figuraId);
          if (!figura) return null;
          const esLaUltima = figuraId === ultimaFiguraId;
          return (
            <li
              key={figuraId}
              className={`flex items-center gap-1 rounded-full border-2 px-3 py-1 ${
                esLaUltima
                  ? "border-acento bg-casa-yellow ring-2 ring-acento"
                  : "border-wood-dark bg-parchment-dark"
              }`}
            >
              <span aria-hidden="true" className="text-xl">
                {figura.icono}
              </span>
              <span className="text-xs font-bold text-ink">{figura.nombre}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
