# Quickstart: Lotería Multijugador

## Onboarding (solo la primera vez por sesión de navegador)

0. Al abrir la app por primera vez en la sesión (`sessionStorage` sin la bandera
   `loteria-onboarding-completo`), aparece el wizard de `components/onboarding/Onboarding.tsx`
   sobre toda la pantalla: **nombre** (el niño de bienvenida; registra el nombre vía
   `POST /api/game/name`, FR-020) → **reglas** (la abuela explica cómo se juega) →
   **simulación** de ejemplo con botones Atrás/Siguiente (marcar una figura, completar una fila
   para ganar, y cómo se ve no ganar, con el abuelo y un dicho) → **aviso de 2 créditos de
   bienvenida**. Al terminar, se graba la bandera en `sessionStorage` y no se repite mientras dure
   la sesión de esa pestaña.

## Flujo de un jugador

1. Abre la app → `app/page.tsx` genera/recupera su `playerId` de `sessionStorage` y llama a
   `POST /api/game/join`. Recibe sus créditos (2 si es nuevo) y abre la conexión
   `GET /api/game/stream`.
2. Ve el `SelectorDeCartones`: los 10 cartones fijos, con los que ya tiene créditos suficientes
   habilitados. Previsualiza hasta 2 (sus 2 créditos) vía `POST /api/game/select-cards` —
   **gratis y reversible**: puede agregar y quitar cartones de la previsualización tantas veces
   como quiera sin gastar créditos, y ve el grid real de cada uno que previsualiza (`Carton` en
   modo no interactivo) para decidir con confianza.
3. Con al menos un cartón previsualizado, aparece el botón "Estoy listo". Al pulsarlo, llama a
   `POST /api/game/ready` y se ve "X de Y listos — falta: ..." con quién más falta por confirmar
   en la sala (FR-017). El sorteo **no** arranca hasta que **todos** los jugadores con al menos un
   cartón previsualizado están listos — ya no alcanza con que un solo jugador lo pulse por todos.
   En cuanto el último participante confirma, el servidor arranca solo, sin ningún clic extra:
   descuenta 1 crédito por cada cartón previsualizado de cada jugador de la sala y los convierte
   en cartones en juego reales (evento privado `cartones_confirmados`), y dispara una cuenta
   regresiva sincronizada (eventos SSE `cuenta_regresiva`: 3, 2, 1) que ven todos los jugadores;
   al llegar a 0 la partida pasa a `en_curso` y el servidor empieza a cantar figuras cada
   `intervaloSorteoMs` (por defecto ~4s), transmitidas por SSE como eventos `ficha_cantada`. Si un
   jugador cambia su previsualización después de haberse marcado listo, vuelve a quedar "no
   listo" automáticamente.
4. El jugador ve la `MesaSuperior` actualizarse en tiempo real. En modo manual (por defecto), hace
   clic en la figura correspondiente dentro de su `Carton` — la UI llama a
   `POST /api/game/mark`; si el servidor confirma, llega un evento `marca_actualizada` por SSE y
   la celda se pinta como marcada.
5. Con el `ModoSwitch` en automático, las celdas se marcan solas al recibir `ficha_cantada` sin
   ninguna llamada extra del jugador (el servidor auto-marca y emite `marca_actualizada`).
6. Cuando algún `CartonEnJuego` completa fila/columna/diagonal, el servidor detiene el sorteo,
   reparte el premio en créditos (FR-026: el total de cartones en juego esa partida, dividido
   entre los ganadores si hay empate), emite `partida_finalizada` a todos, y el `AnuncioGanador`
   se muestra en pantalla — con la familia festejando y el monto ganado si el jugador local
   ganó, o el abuelo con un dicho si no le tocó ganar.
7. Cualquier jugador puede pulsar "Jugar de nuevo" en el `AnuncioGanador`, lo que llama a
   `POST /api/game/restart` (FR-016) y devuelve a todos a la pantalla de selección de cartones
   (paso 2); el saldo de cada jugador nunca queda por debajo de 2, pero si ganó un premio en
   esta partida, lo conserva (FR-015/FR-026, versión de prueba).

## Verificación manual

- Abrir la app en una pestaña nueva (o borrar `sessionStorage`) y confirmar que aparece el
  onboarding completo antes de poder jugar; completar el nombre y confirmar que aparece en
  `ListaJugadores` para otra pestaña/sesión conectada a la misma sala. Recargar la página y
  confirmar que el onboarding **no** se repite.
- Previsualizar un cartón y confirmar que los créditos **no** bajan; previsualizar un segundo y
  confirmar que un tercero se rechaza (409 `creditos_insuficientes`) aunque ningún crédito se
  haya gastado todavía. Quitar uno de la previsualización y confirmar que se puede reemplazar por
  otro sin límite de intentos (cambiar de opinión libremente).
- Con dos jugadores en la sala, cada uno con un cartón previsualizado: que solo uno pulse "Estoy
  listo" y confirmar que la partida **sigue en `espera`** ("1 de 2 listos — falta: [el otro
  nombre]"); que el segundo también pulse "Estoy listo" y confirmar que **recién ahí** arranca
  solo, bajan los créditos (evento `cartones_confirmados`) y se ve/oye la cuenta 3, 2, 1 antes de
  la primera ficha. Confirmar además que si un jugador cambia su previsualización después de
  marcarse listo, el botón vuelve a mostrar "Estoy listo" (no listo) y el contador lo refleja.
- Con dos pestañas del navegador abiertas en la misma URL, confirmar que ambas reciben la misma
  secuencia de `ficha_cantada` al mismo tiempo (SC-002).
- Intentar marcar una figura no cantada aún → debe rechazarse (409 `figura_no_cantada`).
- Provocar un empate (dos jugadores completan patrón con la misma ficha) → `partida_finalizada`
  debe listar ambos jugadores como ganadores, con `premioTotal` = suma de todos los cartones en
  juego esa partida y `premioPorGanador` = esa suma dividida entre 2 (división entera).
- Un jugador con 1 cartón en juego gana solo → confirmar que su saldo sube en `premioTotal`
  créditos (el pozo completo, no solo el suyo) vía el evento privado `creditos_actualizados`,
  sin que el jugador tenga que hacer ninguna acción para verlo reflejado.
- Activar el modo automático (`ModoSwitch`) y confirmar visualmente que el knob se mueve
  limpiamente de un extremo al otro (no se queda "a medias"), y que el 100% de las figuras
  cantadas que están en los cartones del jugador se marcan solas, sin ningún clic (SC-003);
  desactivarlo y confirmar que vuelve a requerir clic manual.
- Terminar una partida y pulsar "Jugar de nuevo": confirmar que la partida vuelve a `espera`;
  un jugador que perdió y quedó con menos de 2 créditos sube al piso de 2, pero un jugador que
  ganó un premio y quedó con más de 2 **conserva** ese saldo mayor (FR-015/FR-026 — antes se
  pisaba todo a 2, perdiendo cualquier premio); confirmar que un jugador que intente reiniciar
  mientras la partida ya está `en_curso` recibe 409 `partida_no_finalizada`.
- Con la partida ya `en_curso`, intentar llamar `POST /api/game/mode` (directo, sin pasar por la
  UI) → debe rechazarse con 409 `partida_no_en_espera` (FR-009); el modo elegido antes de
  empezar debe quedar fijo el resto de la partida.

## Requisitos de accesibilidad a verificar (Principio II)

- Cada celda de cartón es un `<button>` real, no un `<div onClick>`, para que reciba foco de
  teclado de forma nativa y responda a Enter/Espacio.
- Cada celda tiene `aria-label={figura.nombre}` (no solo el ícono SVG).
- El estado "marcada" no depende solo del color — añadir un indicador adicional (ej. icono de
  check o `aria-pressed="true"`) para usuarios con dificultades de percepción de color.
- Layout responsive: en pantallas angostas, la mesa superior y los cartones se apilan
  verticalmente en vez de generar scroll horizontal.
