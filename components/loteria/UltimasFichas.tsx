import { figuras } from "@/lib/game/figuras";

function figuraPorId(figuraId: string) {
  return figuras.find((figura) => figura.id === figuraId);
}

export default function UltimasFichas({ figurasCantadas }: { figurasCantadas: string[] }) {
  if (figurasCantadas.length === 0) {
    return null;
  }

  const ultimas = [...figurasCantadas].slice(-3).reverse();

  return (
    <div
      aria-label="Últimas fichas cantadas"
      className="fixed inset-x-0 top-0 z-30 flex flex-wrap items-center justify-center gap-2 border-b-4 border-wood-dark bg-wood/95 px-3 py-2 shadow-md backdrop-blur-sm"
    >
      <span className="text-xs font-bold uppercase tracking-wide text-parchment/80">
        Últimas:
      </span>
      {ultimas.map((figuraId, indice) => {
        const figura = figuraPorId(figuraId);
        if (!figura) return null;
        return (
          <span
            key={figuraId}
            className={`flex items-center gap-1 rounded-full border-2 px-2 py-0.5 text-xs font-bold ${
              indice === 0
                ? "border-acento bg-casa-yellow text-ink"
                : "border-parchment/40 bg-wood-dark text-parchment"
            }`}
          >
            <span aria-hidden="true">{figura.icono}</span>
            {figura.nombre}
          </span>
        );
      })}
    </div>
  );
}
