# Feature Specification: Lotería Multijugador

**Feature Branch**: `001-loteria-animalitos`
**Created**: 2026-08-19
**Status**: Draft
**Input**: User description: "Juego de Lotería/Bingo venezolano ('animalitos'), multijugador, con cartones 4x4, modo manual y automático de marcado, y sistema de créditos para seleccionar cartones."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Jugar una partida en modo manual (Priority: P1)

Un jugador entra a una partida, usa sus créditos para seleccionar uno o más de los 10 cartones
predefinidos, y luego observa la mesa superior donde van saliendo las fichas sorteadas
(animales, objetos, herramientas, plantas, deportes, etc.). Cada vez que sale una ficha que
está presente en alguno de sus cartones, el jugador debe hacer clic/tap sobre esa figura en el
cartón correspondiente para marcarla. El jugador gana en cuanto completa el patrón de victoria
en alguno de sus cartones.

**Why this priority**: Es la mecánica central del juego — sin esto no existe producto. Todo lo
demás (modo automático, multijugador, créditos) es una variación o complemento sobre este flujo
base.

**Independent Test**: Puede probarse completamente con un solo jugador: seleccionar un cartón,
iniciar una partida, dejar que salgan fichas, marcarlas manualmente y verificar que el sistema
detecta la victoria al completarse el patrón.

**Acceptance Scenarios**:

1. **Given** un jugador con al menos 1 crédito disponible, **When** selecciona un cartón de los
   10 disponibles, **Then** el sistema descuenta el crédito correspondiente y el cartón queda
   asignado a su partida.
2. **Given** una partida en curso con un cartón activo, **When** la mesa superior muestra una
   ficha que está presente en el cartón del jugador, **Then** el jugador puede hacer clic sobre
   esa figura en su cartón para marcarla.
3. **Given** un jugador intenta marcar una figura de su cartón, **When** esa figura todavía no
   ha sido cantada por la mesa superior, **Then** el sistema rechaza la marca (no permite marcar
   fichas no sorteadas).
4. **Given** un cartón con el patrón de victoria completo por fichas ya cantadas y marcadas,
   **When** se marca la última figura del patrón, **Then** el sistema declara al jugador ganador
   de la partida y detiene el sorteo.

---

### User Story 2 - Alternar entre marcado manual y automático (Priority: P2)

Antes de que empiece el sorteo, un jugador activa un switch/toggle para que sus cartones se
marquen automáticamente cada vez que una figura presente en ellos sea cantada, sin necesidad de
hacer clic. **[Modificado]** Esta elección se hace mientras la partida está en espera; una vez
que arranca el sorteo, el modo elegido queda fijo para el resto de esa partida — no hay forma de
cambiarlo a mitad de juego (evita confusiones sobre qué está pasando con las marcas del jugador
a mitad de partida).

**Why this priority**: Mejora la experiencia (menos posibilidad de perder por descuido) pero no
es indispensable para que el juego funcione — el modo manual (US1) ya es un producto jugable
completo.

**Independent Test**: Antes de comenzar el sorteo, activar el switch de modo automático,
comenzar la partida y verificar que las figuras cantadas se marcan solas en los cartones del
jugador sin interacción adicional, y que el control para cambiar de modo ya no está disponible
mientras la partida esté en curso.

**Acceptance Scenarios**:

1. **Given** un jugador con el modo automático activado antes de comenzar, **When** la mesa
   superior canta una figura presente en uno de sus cartones, **Then** esa figura se marca
   automáticamente sin que el jugador haga clic.
2. **Given** una partida todavía en espera, **When** el jugador cambia entre modo manual y
   automático varias veces, **Then** el sistema acepta el cambio cada vez, porque la partida
   aún no comenzó.
3. **Given** una partida ya en curso, **When** el jugador intenta cambiar de modo (incluyendo
   una llamada directa a la API), **Then** el sistema rechaza el cambio y el modo permanece el
   que estaba activo al comenzar el sorteo.

---

### User Story 3 - Partida multijugador sincronizada (Priority: P3)

Varios jugadores participan en la misma partida al mismo tiempo. Todos ven la misma mesa
superior con las mismas fichas sorteadas, en el mismo orden y al mismo tiempo, pero cada
jugador solo ve y puede interactuar con los cartones que él mismo seleccionó — nunca los
cartones de otros jugadores. Cuando cualquier jugador completa el patrón de victoria, la
partida termina para todos y se anuncia quién ganó.

**Why this priority**: Es lo que convierte el juego en "lotería" real (varias personas jugando
la misma tanda de fichas), pero el valor central del juego (US1) y su mejora de UX (US2) pueden
construirse y probarse primero contra una sola sesión antes de resolver la sincronización entre
múltiples jugadores.

**Independent Test**: Abrir la misma partida desde dos sesiones/dispositivos distintos, verificar
que ambas ven las mismas fichas cantadas en el mismo momento, que cada una solo ve sus propios
cartones, y que cuando una gana, la otra recibe la notificación de fin de partida.

**Acceptance Scenarios**:

1. **Given** dos o más jugadores en la misma partida, **When** la mesa superior canta una nueva
   ficha, **Then** todos los jugadores de esa partida ven la misma ficha aparecer al mismo tiempo.
2. **Given** dos jugadores en la misma partida, **When** el jugador A selecciona sus cartones,
   **Then** el jugador B no puede ver ni interactuar con los cartones del jugador A.
3. **Given** una partida multijugador en curso, **When** un jugador completa el patrón de
   victoria, **Then** el sorteo se detiene para todos y todos los jugadores reciben el anuncio
   de quién ganó.

---

### Edge Cases

- ¿Qué pasa si un jugador no tiene créditos suficientes para seleccionar ningún cartón? El
  sistema MUST impedir la selección y comunicar claramente que no hay créditos disponibles.
- ¿Qué pasa si una ficha ya fue cantada y vuelve a "salir"? No debe ocurrir — el sistema MUST
  garantizar que cada ficha se canta como máximo una vez por partida.
- ¿Qué pasa si dos jugadores completan el patrón de victoria con la misma ficha cantada
  (empate exacto)? El sistema MUST declarar a ambos como ganadores de esa partida.
- ¿Qué pasa si un jugador se desconecta o cierra la pestaña a mitad de partida? La partida MUST
  continuar para el resto de los jugadores; el jugador desconectado pierde la oportunidad de
  marcar fichas mientras esté fuera, pero conserva sus cartones y créditos gastados.
- ¿Qué pasa si se agotan todas las fichas de la bolsa sin que nadie complete el patrón? La
  partida MUST finalizar sin ganador y notificarlo a todos los jugadores.
- ¿Qué pasa si un jugador intenta marcar manualmente una figura que no está en ninguno de sus
  cartones o que no ha salido todavía? El sistema MUST ignorar/rechazar esa acción sin afectar
  el resto del juego.
- **[Nuevo]** ¿Qué pasa si un jugador se marca "listo" (FR-017) y luego, antes de que el resto
  confirme, cambia su previsualización de cartones? El sistema MUST desmarcarlo como listo
  automáticamente; debe volver a confirmar tras el cambio para que se lo vuelva a contar entre
  los jugadores listos.
- **[Nuevo]** ¿Qué pasa si un jugador entra a la sala pero nunca previsualiza ningún cartón
  mientras los demás sí y se marcan listos? Ese jugador sin cartones no cuenta como
  "participante" para efectos de FR-017 — el sorteo puede arrancar sin que él confirme nada,
  porque no tiene nada en juego todavía.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema MUST ofrecer un catálogo fijo de 10 cartones predefinidos (siempre
  iguales entre partidas), cada uno organizado en una cuadrícula de 4x4 (16 posiciones) con una
  combinación de figuras de un catálogo amplio y variado (animales, frutas, vegetales, partes
  del cuerpo, utensilios de cocina, prendas de vestir, elementos electrónicos, cosas de la casa,
  herramientas, plantas, deportes y otras figuras típicas de Venezuela). **[Modificado]** El
  catálogo MUST tener suficiente variedad para que los 10 cartones no se superpongan demasiado
  entre sí (ver research.md, Decisión 8) — evita que, en la práctica, siempre tiendan a ganar los
  mismos cartones por compartir casi todas sus figuras.
- **FR-002**: El sistema MUST permitir a cada jugador previsualizar y cambiar libremente cuáles
  de los 10 cartones quiere usar mientras la partida está en espera, sin costo ni compromiso
  hasta que el sorteo realmente comience (ver FR-004 y FR-017) — el jugador puede agregar y
  quitar cartones de su previsualización tantas veces como quiera.
- **FR-003**: El sistema MUST asignar a cada jugador nuevo un saldo inicial de 2 créditos.
- **FR-004**: El sistema MUST impedir previsualizar más cartones de los que el saldo de créditos
  del jugador permita cubrir, pero MUST NOT descontar créditos por el solo hecho de
  previsualizar. El descuento real de 1 crédito por cada cartón previsualizado ocurre recién
  cuando comienza el sorteo (FR-017), momento en el que la previsualización de cada jugador se
  convierte en sus cartones en juego definitivos para esa partida.
- **FR-005**: El sistema MUST realizar el sorteo de fichas de forma aleatoria y sin repetición
  dentro de una misma partida, mostrando las fichas sorteadas en una "mesa superior" visible
  para todos los jugadores de esa partida.
- **FR-006**: El sistema MUST sincronizar la mesa superior (orden y momento de aparición de cada
  ficha) entre todos los jugadores de una misma partida, de modo que todos vean la misma ficha
  cantada al mismo tiempo.
- **FR-007**: El sistema MUST permitir a cada jugador ver y operar exclusivamente los cartones
  que él mismo seleccionó, sin poder ver ni interactuar con los cartones de otros jugadores de
  la misma partida.
- **FR-008**: En modo manual, el sistema MUST permitir marcar en un cartón únicamente figuras
  que ya hayan sido cantadas por la mesa superior, mediante clic/tap del jugador.
- **FR-009**: **[Modificado]** El sistema MUST ofrecer un control (switch/toggle) por jugador
  para elegir entre modo de marcado manual y modo de marcado automático **antes** de que
  comience el sorteo (mientras la partida está en `espera`). Una vez que el sorteo arrancó, el
  sistema MUST impedir cambiar de modo — ni ocultando el control en la interfaz ni aceptando el
  cambio del lado del servidor si se invoca directamente. Reemplaza el requisito original de
  "en cualquier momento de la partida".
- **FR-010**: En modo automático, el sistema MUST marcar automáticamente en los cartones del
  jugador cualquier figura cantada que esté presente en ellos, sin requerir clic.
- **FR-011**: El sistema MUST detectar cuándo un cartón completa el patrón de victoria — definido
  como cualquier fila horizontal completa, cualquier columna vertical completa, o cualquiera de
  las dos diagonales completas de 4 figuras — usando solo figuras que ya fueron cantadas, y MUST
  declarar la partida ganada en cuanto esto ocurra.
- **FR-012**: El sistema MUST detener el sorteo de fichas para todos los jugadores en cuanto se
  declara un ganador, y MUST notificar el resultado a todos los participantes de la partida.
- **FR-013**: El sistema MUST agrupar a todos los jugadores conectados en una única sala pública
  compartida por partida (sin salas privadas ni códigos de invitación en esta versión), de modo
  que esa sala tenga su propia mesa superior independiente mientras esté en curso.
- **FR-014**: Una vez iniciado el sorteo (ver FR-017), el sistema MUST controlar el ritmo de
  aparición de fichas de forma completamente automática mediante un temporizador (una ficha
  nueva cada cierto intervalo fijo de tiempo), sin depender de que una persona cante las fichas
  manualmente como en la versión física del juego.
- **FR-015**: **[Modificado por segunda vez — ver FR-026]** El sistema MUST asegurar que el saldo
  de créditos de cada jugador nunca sea menor a 2 al empezar una partida nueva (versión de
  prueba: siempre se puede seguir jugando). Esto **NO MUST** pisar créditos ganados: si un
  jugador terminó la partida anterior con más de 2 créditos (por ejemplo, por haber ganado un
  premio, FR-026), MUST conservar ese saldo mayor al empezar la siguiente. Reemplaza la versión
  anterior de este requisito, que recargaba el saldo a 2 siempre — eso habría vaciado cualquier
  premio apenas terminada la partida en la que se ganó.
- **FR-016**: Al finalizar una partida (por victoria de uno o más jugadores, o por agotarse la
  bolsa de fichas sin ganador), el sistema MUST permitir iniciar una nueva partida en la misma
  sala pública, con una nueva bolsa de fichas completa y con los créditos de cada jugador
  recargados a 2 (FR-015).
- **FR-017**: **[Modificado]** El sistema MUST esperar a que **todos** los jugadores con al menos
  un cartón previsualizado se marquen individualmente como "listo" antes de iniciar el sorteo —
  previsualizar un cartón por sí solo NO MUST arrancar el sorteo automáticamente ni descontar
  créditos, y tampoco alcanza con que un solo jugador confirme por todos. En cuanto el último
  jugador participante (con ≥1 cartón previsualizado) se marca listo, el sorteo arranca
  automáticamente para toda la sala, sin un clic adicional de nadie; ese es el momento en que la
  previsualización de cada jugador se compromete (descuento de créditos incluido, FR-004). El
  sistema MUST mostrar en todo momento cuántos jugadores ya están listos sobre el total de
  participantes, y quiénes faltan por confirmar. Si un jugador cambia su previsualización
  (agrega o quita un cartón) después de haberse marcado listo, el sistema MUST volver a marcarlo
  como no listo — su confirmación anterior ya no refleja lo que tiene elegido. Reemplaza el
  requisito original, en el que un único jugador ("Comenzar sorteo") arrancaba el sorteo para
  toda la sala sin que el resto tuviera que confirmar nada.
- **FR-018**: Entre la acción de "Comenzar sorteo" y el primer sorteo real de una ficha, el
  sistema MUST mostrar una cuenta regresiva (3, 2, 1) sincronizada para todos los jugadores de la
  sala, dándoles tiempo a prepararse antes de que empiecen a salir fichas.
- **FR-019**: Cuando el jugador local sea uno de los ganadores de la partida, el sistema MUST
  mostrar una animación de celebración claramente distinguible del caso "no ganaste"/"sin
  ganador", además del anuncio textual.
- **FR-020**: La primera vez que un jugador entra a la app en su sesión de navegador, el sistema
  MUST pedirle un nombre antes de dejarlo jugar, y MUST mostrar ese nombre a los demás jugadores
  de la sala (roster de "quién está jugando"). Este registro es **"soft"**: vive únicamente en
  memoria del servidor junto con el resto del estado de la partida, sin base de datos ni cuenta
  persistente — se pierde si el servidor se reinicia, igual que el resto del estado.
- **FR-021**: Antes de dejar jugar por primera vez en la sesión, el sistema MUST explicar las
  reglas del juego y MUST mostrar una simulación de ejemplo (no conectada a una partida real) que
  ilustre cómo se marca un cartón, cómo se ve completar el patrón de victoria (ganar), y cómo se
  ve no haber ganado.
- **FR-022**: Tras la explicación de reglas y antes de llegar a la pantalla de selección de
  cartones, el sistema MUST notificar explícitamente al jugador que recibió 2 créditos de
  bienvenida.
- **FR-023**: **[Modificado]** Esta bienvenida completa (nombre, reglas, simulación, aviso de
  créditos) MUST mostrarse una sola vez por sesión de navegador — si el jugador ya la completó,
  las siguientes veces que abra o recargue la app MUST ir directo a la pantalla de juego. Esa
  regla depende de que el servidor todavía recuerde el nombre de ese jugador (FR-020): si el
  registro "soft" se perdió (por ejemplo, el servidor se reinició) mientras la bandera local del
  navegador seguía diciendo "onboarding completo", el sistema MUST detectar la inconsistencia
  (comparando contra el `nombre` que devuelve el servidor en `POST /api/game/join`, no solo la
  bandera local) y volver a mostrar el onboarding — de lo contrario el jugador queda sin nombre
  registrado de forma permanente en esa pestaña, invisible en el roster de la sala (FR-020) y sin
  poder ver reflejado su propio estado de "listo" (FR-017). Reemplaza la versión anterior, que
  confiaba solo en la bandera local de `sessionStorage` sin verificar contra el servidor.
- **FR-024**: **[Modificado]** Los 10 cartones MUST ser exclusivos dentro de una misma sala: el
  sistema MUST impedir que dos jugadores previsualicen o tengan en juego el mismo cartón al mismo
  tiempo. No hay turnos ni orden de prioridad — es "primero en tomarlo, se lo lleva" en tiempo
  real; el sistema MUST mostrar a todos los jugadores, al instante, qué cartones ya están tomados
  y por quién, para que puedan elegir entre los que sigan libres. Esto reemplaza la asunción
  original de que los cartones eran plantillas compartidas sin exclusividad (ver Assumptions).
- **FR-025**: Al finalizar una partida, además de "Jugar de nuevo" (FR-016), el sistema MUST
  ofrecer una opción "Salir" que lleve al jugador a una pantalla de cierre con contenido
  cultural/histórico sobre la tradición de la lotería venezolana (narrado por el mismo personaje
  que explica las reglas en el onboarding, FR-021). Esa pantalla de cierre MUST incluir también
  un botón secundario, visualmente más chico que la opción principal, para volver a jugar por si
  el jugador cambia de idea, sin tener que pasar de nuevo por "Jugar de nuevo" en el anuncio de
  ganador.
- **FR-026**: Cuando una partida termina con uno o más ganadores, el sistema MUST repartir un
  premio en créditos entre ellos, calculado así:
  - El **premio total** MUST ser igual a la cantidad total de cartones en juego en esa partida,
    sumando los cartones de **todos** los jugadores (no solo de los ganadores) — 1 cartón en
    juego equivale a 1 crédito ya gastado por ese jugador al comenzar el sorteo (FR-004).
  - Si hay un único jugador ganador, MUST llevarse el premio total completo.
  - Si hay un empate entre varios jugadores, el premio total MUST dividirse en partes iguales
    entre ellos usando división entera (redondeo hacia abajo). Si la división no es exacta, el
    resto MUST quedar sin repartir ("se lo queda la casa") — no hay una cuenta de banca real que
    lo acumule en esta versión, ese resto simplemente no se asigna a ningún jugador.
  - Si nadie completa el patrón de victoria (bolsa agotada), no hay premio que repartir.
  - El sistema MUST notificar a cada jugador ganador su nuevo saldo de créditos (incluyendo el
    premio) sin que tenga que refrescar la página ni volver a hacer una acción propia.

### Key Entities

- **Jugador**: Persona que participa en una partida. Atributos clave: identificador, nombre
  (registrado en el onboarding, o ninguno si todavía no lo hizo), saldo de créditos disponibles,
  modo de marcado activo (manual/automático), cartones seleccionados en la partida actual, y si
  está marcado como "listo" para arrancar el sorteo (FR-017) — se reinicia a no-listo cada vez
  que cambia su previsualización de cartones o que comienza una partida nueva.
- **Cartón**: Una de las 10 plantillas predefinidas de cuadrícula 4x4. Atributos clave:
  identificador (1–10), disposición fija de 16 figuras, estado de marcado (qué posiciones están
  marcadas) por jugador que lo esté usando. Exclusivo por sala: como máximo un jugador a la vez
  lo tiene previsualizado o en juego (FR-024).
- **Figura/Ficha**: Elemento base del juego (animal, objeto, herramienta, planta, deporte, u
  otro ícono típico venezolano). Atributos clave: identificador, nombre, categoría, representación
  visual.
- **Partida**: Una instancia de juego en curso. Atributos clave: identificador, estado (en
  espera / en curso / finalizada), lista de jugadores participantes, secuencia de fichas ya
  cantadas, ficha actual, ganador(es) cuando finaliza, y el premio total/por-ganador repartido
  al finalizar (FR-026).
- **Bolsa de Fichas**: Conjunto de figuras disponibles para sortear dentro de una partida
  específica, del cual se van retirando fichas sin repetición a medida que se cantan.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un jugador nuevo puede seleccionar sus cartones y unirse a una partida en curso o
  nueva en menos de 1 minuto desde que abre la aplicación.
- **SC-002**: El 100% de las fichas mostradas en la mesa superior aparecen sincronizadas para
  todos los jugadores de una misma partida con una diferencia perceptible menor a 1 segundo
  entre ellos.
- **SC-003**: En modo automático, el 100% de las figuras cantadas que están presentes en los
  cartones de un jugador quedan marcadas sin ninguna acción manual de su parte.
- **SC-004**: El sistema detecta y anuncia correctamente al ganador en el 100% de las partidas en
  las que se completa el patrón de victoria, sin falsos positivos ni negativos.
- **SC-005**: Un jugador puede identificar cuántos créditos le quedan y cuántos cartones puede
  seleccionar con ellos en todo momento, sin necesidad de cálculos adicionales de su parte.

## Assumptions

- El "cantador" tradicional (la persona que mete la mano en la bolsa) se reemplaza por completo
  por el sistema, que sortea y muestra las fichas automáticamente; no existe un rol de jugador
  humano que cante las fichas para los demás.
- **[Reemplazado por FR-024]** Se asumió originalmente que los 10 cartones eran plantillas
  compartidas sin exclusividad entre jugadores. El producto pidió explícitamente lo contrario:
  cada cartón es un recurso único de la sala, no se puede repetir entre jugadores en la misma
  partida (ver FR-024 y research.md, Decisión 6, para el mecanismo sin turnos elegido).
- Un cartón seleccionado y pagado con crédito pertenece al jugador únicamente durante esa
  partida; no hay evidencia en la descripción de que los cartones se conserven como propiedad
  permanente entre partidas distintas.
- **[Reemplazado por FR-026]** La compra de créditos adicionales sigue **fuera de alcance** de
  esta primera versión, pero el otorgamiento de créditos por victoria **sí** se implementó: el
  ganador (o los ganadores, repartido) se lleva un premio en créditos igual al total de cartones
  en juego esa partida. Además, el saldo nunca baja de 2 créditos al empezar una partida nueva
  (FR-015) — no hay noción de "quedarse sin poder jugar más" dentro de una misma sesión, pero
  ahora sí hay una razón real para acumular más de 2: ganar.
- No se especificó un límite máximo de jugadores por partida; se asume que el sistema debe
  soportar al menos un pequeño grupo (orden de 2 a 10 jugadores) de forma simultánea para la
  primera versión, sin límite estricto definido en esta especificación.
- No se especificó un sistema de cuentas/autenticación persistente; el saldo de créditos y los
  cartones seleccionados no necesitan persistir entre visitas futuras del jugador (fuera de
  alcance para esta versión). Dentro de la misma sesión, los cartones nunca persisten entre
  partidas, pero el saldo de créditos **sí** puede acumularse de una partida a otra si el
  jugador va ganando (FR-015/FR-026) — solo se garantiza un piso de 2, no un techo.
- El intervalo exacto del temporizador de sorteo (cada cuántos segundos sale una ficha nueva) no
  fue especificado; se asume un valor fijo razonable (del orden de 3 a 5 segundos) que permita a
  los jugadores marcar sus cartones a tiempo, ajustable en configuración durante el diseño.
- Al haber una única sala pública por partida (sin salas privadas), se asume que todos los
  jugadores conectados durante la ventana de selección de cartones participan de la misma
  partida; no hay límite estricto de jugadores simultáneos definido para esta versión.
- El nombre registrado en el onboarding (FR-020) no se valida contra duplicados ni contenido
  inapropiado en esta versión — cualquier texto no vacío (hasta 20 caracteres) es válido; es un
  registro "soft" de una versión de prueba, no una cuenta real.
- Los dichos/refranes que dice el abuelo al perder (FR-023, tono venezolano informal) son un set
  fijo de frases de ejemplo pensadas para esta versión; se pueden ampliar o reemplazar fácilmente
  editando `lib/game/frasesAbuelo.ts` sin tocar el resto del juego.
