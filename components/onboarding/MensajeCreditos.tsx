export default function MensajeCreditos({ onContinuar }: { onContinuar: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <span aria-hidden="true" className="animate-pop-in text-6xl">
        🎁
      </span>
      <h2 className="text-xl font-black text-ink">¡Recibiste 2 créditos de bienvenida!</h2>
      <p className="max-w-xs text-ink/80">
        Usalos para elegir tus cartones. Como esto es una versión de prueba, tus créditos se
        recargan a 2 al terminar cada partida.
      </p>
      <button
        type="button"
        onClick={onContinuar}
        className="rounded-lg border-2 border-wood-dark bg-acento px-5 py-2 font-bold uppercase text-parchment shadow-md hover:brightness-110"
      >
        A jugar
      </button>
    </div>
  );
}
