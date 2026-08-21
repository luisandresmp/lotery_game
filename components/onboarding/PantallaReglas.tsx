import Image from "next/image";

export default function PantallaReglas({ onSiguiente }: { onSiguiente: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <Image
        src="/abuela_reglas.png"
        alt=""
        aria-hidden="true"
        width={364}
        height={423}
        className="h-48 w-auto"
      />
      <h2 className="text-xl font-black text-ink">Así se juega</h2>
      <ul className="w-full max-w-sm list-none space-y-2 text-left text-ink/90">
        <li>🎴 Elegís tus cartones — cada uno es una cuadrícula de 16 figuras.</li>
        <li>📣 En la mesa van saliendo fichas al azar, una por una.</li>
        <li>👆 Si una ficha está en tu cartón, la marcás (a mano o en modo automático).</li>
        <li>🏆 ¡Ganás cuando completás una fila, una columna o una diagonal entera!</li>
      </ul>
      <button
        type="button"
        onClick={onSiguiente}
        className="rounded-lg border-2 border-wood-dark bg-acento px-5 py-2 font-bold uppercase text-parchment shadow-md hover:brightness-110"
      >
        Siguiente
      </button>
    </div>
  );
}
