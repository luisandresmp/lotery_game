import Image from "next/image";

export default function PantallaCultural({ onJugarDeNuevo }: { onJugarDeNuevo: () => void }) {
  return (
    <div
      role="dialog"
      aria-label="Un poco de historia sobre la lotería"
      className="fixed inset-0 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="animate-pop-in flex w-full max-w-md flex-col items-center gap-3 rounded-lg border-4 border-wood-dark bg-parchment p-6 text-center shadow-xl">
        <Image
          src="/abuela_reglas.png"
          alt=""
          aria-hidden="true"
          width={364}
          height={423}
          className="h-40 w-auto"
        />
        <h2 className="text-lg font-black text-ink">¿Sabías que...?</h2>
        <p className="text-sm text-ink/90">
          La lotería llegó a Venezuela hace más de un siglo, heredada de los
          juegos de azar españoles, y con el tiempo se hizo costumbre propia: en plazas, ferias
          y reuniones familiares, alguien &ldquo;cantaba&rdquo; las figuras mientras los demás
          cubrían sus cartones con granos de maíz o piedritas.
        </p>
        <p className="text-sm text-ink/90">
          Las figuras (el chivo, el gallo, la estrella...) reemplazaban a los números para que
          todos pudieran jugar, supieran leer o no. Hoy sigue siendo parte del imaginario
          popular venezolano — y hasta un juego de azar informal en la calle además de este
          juego de mesa entre familia y amigos.
        </p>
        <button
          type="button"
          onClick={onJugarDeNuevo}
          className="mt-1 rounded-md border-2 border-wood-dark bg-acento px-3 py-1.5 text-sm font-bold uppercase text-parchment hover:brightness-110"
        >
          Jugar de nuevo
        </button>
      </div>
    </div>
  );
}
