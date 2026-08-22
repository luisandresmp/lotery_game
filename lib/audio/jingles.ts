let contextoAudio: AudioContext | null = null;

function obtenerContexto(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const ClaseAudioContext =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!ClaseAudioContext) return null;
  if (!contextoAudio) {
    contextoAudio = new ClaseAudioContext();
  }
  if (contextoAudio.state === "suspended") {
    contextoAudio.resume().catch(() => {});
  }
  return contextoAudio;
}

function tocarNota(
  contexto: AudioContext,
  frecuencia: number,
  inicio: number,
  duracion: number,
  tipo: OscillatorType,
  volumen: number
): void {
  const oscilador = contexto.createOscillator();
  const ganancia = contexto.createGain();
  oscilador.type = tipo;
  oscilador.frequency.value = frecuencia;
  const tiempoInicio = contexto.currentTime + inicio;
  ganancia.gain.setValueAtTime(0, tiempoInicio);
  ganancia.gain.linearRampToValueAtTime(volumen, tiempoInicio + 0.02);
  ganancia.gain.exponentialRampToValueAtTime(0.001, tiempoInicio + duracion);
  oscilador.connect(ganancia);
  ganancia.connect(contexto.destination);
  oscilador.start(tiempoInicio);
  oscilador.stop(tiempoInicio + duracion + 0.05);
}

export function reproducirVictoria(): void {
  const contexto = obtenerContexto();
  if (!contexto) return;
  const arpegio = [523.25, 659.25, 783.99, 1046.5];
  arpegio.forEach((frecuencia, indice) => {
    tocarNota(contexto, frecuencia, indice * 0.12, 0.25, "square", 0.12);
  });
  [1046.5, 1318.51, 1567.98].forEach((frecuencia) =>
    tocarNota(contexto, frecuencia, arpegio.length * 0.12, 0.6, "triangle", 0.1)
  );
}

export function reproducirDerrota(): void {
  const contexto = obtenerContexto();
  if (!contexto) return;
  const descenso = [392, 369.99, 349.23, 261.63];
  descenso.forEach((frecuencia, indice) => {
    tocarNota(contexto, frecuencia, indice * 0.25, 0.4, "sawtooth", 0.1);
  });
}
