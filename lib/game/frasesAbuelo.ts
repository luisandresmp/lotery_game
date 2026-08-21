export const frasesAbueloPierde: string[] = [
  "Tranquilo, mijo, la próxima cae la lotería de verdad.",
  "Así es esta vaina: hoy no se pudo, pero ahorita salimos de esa.",
  "No llores por la ficha que no salió, que pa'eso hay más partidas.",
  "Ni modo, chamo, hoy la lotería no te quiso ver.",
  "Como dice el dicho: al mal tiempo, buena cara.",
  "No es que perdiste, es que estás calentando pa' la próxima.",
  "Eso pasa hasta en las mejores familias, ¡dale que la próxima es tuya!",
  "Vale, no te amargues el guarapo, que la lotería siempre da revancha.",
  "El que no arriesga, no gana... ¡pero ya lo intentaste! Échale pichón a la próxima.",
  "No hay mal que dure cien años, y esta racha tampoco.",
];

export function fraseAbueloAleatoria(): string {
  const indice = Math.floor(Math.random() * frasesAbueloPierde.length);
  return frasesAbueloPierde[indice];
}
