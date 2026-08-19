import { figuras } from "@/lib/game/figuras";

function figuraPorId(figuraId: string) {
  return figuras.find((figura) => figura.id === figuraId);
}

export default function MesaSuperior({ figurasCantadas }: { figurasCantadas: string[] }) {
  const ultimaFiguraId = figurasCantadas[figurasCantadas.length - 1];

  return (
    <section aria-label="Mesa superior: fichas ya cantadas" className="w-full">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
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
              aria-label={figura.nombre}
              className={`flex h-12 w-12 items-center justify-center rounded-full text-2xl ${
                esLaUltima ? "bg-yellow-400 ring-2 ring-yellow-600" : "bg-slate-200"
              }`}
            >
              <span aria-hidden="true">{figura.icono}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
