# Tasks: Lotería Multijugador

**Input**: Design documents from `specs/001-loteria-animalitos/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/api.md, quickstart.md

**Tests**: La constitución del proyecto recomienda (sin exigir) tests para la lógica de juego no
trivial (barajado, verificación de victoria) — ver `research.md`, Decisión 4. Por eso este plan
incluye tests unitarios acotados a `lib/game/sorteo.ts` y `lib/game/victoria.ts` (Vitest), y no
exige tests de UI/integración para el resto de la feature.

**Organization**: Las tareas están agrupadas por historia de usuario (US1/US2/US3, según
`spec.md`) para poder implementar y probar cada una de forma independiente.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Puede ejecutarse en paralelo (archivos distintos, sin dependencias pendientes)
- **[Story]**: A qué historia de usuario pertenece (US1, US2, US3)
- Cada tarea incluye la ruta de archivo exacta

## Path Conventions

Proyecto único Next.js (App Router). Rutas relativas a la raíz del repo, según `plan.md`:
- Lógica de juego pura: `lib/game/`
- Rutas API: `app/api/game/`
- Componentes: `components/loteria/`
- Tests: `tests/lib/game/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Preparar el proyecto para la nueva feature y retirar el prototipo previo.

- [X] T001 Crear la estructura de carpetas vacías `lib/game/`, `components/loteria/`,
  `app/api/game/`, `tests/lib/game/` según `plan.md`
- [X] T002 [P] Agregar `vitest` como devDependency en `package.json`, crear `vitest.config.ts` en
  la raíz, y agregar el script `"test": "vitest run"` a `package.json` (ver research.md, Decisión 4)
- [X] T003 [P] Eliminar `app/lotery.jsx` y quitar su import de `app/page.jsx` (será reemplazado
  por completo, ver plan.md → Project Structure)

**Checkpoint**: Proyecto listo para recibir la nueva lógica de juego.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Infraestructura de juego compartida por las 3 historias de usuario — sorteo
automático, estado de partida en memoria, y el canal de tiempo real. Ninguna historia puede
implementarse sin esto.

**⚠️ CRITICAL**: No iniciar el Phase 3+ hasta completar esta fase.

- [X] T004 [P] Definir los tipos `Figura`, `Carton`, `CartonEnJuego`, `Jugador`,
  `BolsaDeFichas`, `Partida` en `lib/game/types.ts` según `data-model.md`
- [X] T005 [P] Crear el catálogo fijo de figuras (animales, objetos, herramientas, plantas,
  deportes y otros íconos típicos venezolanos, reutilizando el patrón de SVG inline de
  `app/lotery.jsx` como referencia visual) en `lib/game/figuras.ts` — al menos 16 figuras
  distintas (depende de T004)
- [X] T006 [P] Crear el catálogo fijo de los 10 cartones (`lib/game/cartones.ts`), cada uno con
  16 figuras sin repetición interna, tomadas del catálogo de `lib/game/figuras.ts` (depende de T005)
- [X] T007 [US-shared] Implementar `lib/game/sorteo.ts`: función de barajado sin repetición del
  catálogo de figuras y función que extrae la siguiente figura de la bolsa (depende de T005)
- [X] T008 [US-shared] Implementar `lib/game/victoria.ts`: función que, dado un `CartonEnJuego` y
  el set de figuras ya cantadas, determina si hay fila, columna o diagonal completa (patrón
  resuelto en spec.md FR-011), evaluando **todos** los `CartonEnJuego` de **todos** los jugadores
  en cada sorteo (no detenerse en el primer match) para poder reportar empates (depende de T004)
- [X] T009 [P] Tests unitarios de `lib/game/sorteo.ts` en `tests/lib/game/sorteo.test.ts`:
  verificar que nunca se repite una figura y que se agota toda la bolsa (depende de T007)
- [X] T010 [P] Tests unitarios de `lib/game/victoria.ts` en `tests/lib/game/victoria.test.ts`:
  casos de fila/columna/diagonal ganadora, cartón sin patrón completo, **y un caso de empate**
  (dos `CartonEnJuego` distintos completan su patrón con el mismo set de figuras cantadas → ambos
  deben reportarse como ganadores) (depende de T008)
- [X] T011 Implementar el singleton de estado de la sala pública en `lib/game/state.ts`:
  - Alta de jugador con 2 créditos (FR-003); los créditos de un `Jugador` MUST persistir sin
    resetearse a través de reinicios de partida (FR-015) — nunca se recrea el `Jugador`, solo se
    vacía su lista de cartones al volver a `espera`.
  - Selección/deselección de cartones con validación de créditos (FR-004)
  - Transición `espera → en_curso` al primer cartón seleccionado por cualquier jugador
  - Temporizador de sorteo automático (FR-014, `intervaloSorteoMs` por defecto ~4000ms) que usa
    `sorteo.ts` y `victoria.ts` en cada tick
  - Transición `en_curso → finalizada` por **dos** caminos distintos, ambos MUST implementarse:
    (a) algún `CartonEnJuego` completa un patrón → `finalizada` con `ganadores` (uno o más, ver
    T008/T010), deteniendo el temporizador (FR-012); (b) `bolsa.figurasRestantes` se agota sin que
    nadie gane → `finalizada` con `ganadores: []` (Edge Cases, spec.md)
  - Transición `finalizada → espera` (FR-016) **solo** cuando se invoca explícitamente (ver T017);
    nunca de forma automática por temporizador
  (depende de T004, T006, T007, T008)
- [X] T012 Implementar el mecanismo de difusión en tiempo real en `lib/game/broadcast.ts`: un
  registro de conexiones SSE activas por `playerId`, con soporte para (a) difundir un evento a
  **todos** los jugadores de la sala (`ficha_cantada`, `partida_estado`, `partida_finalizada`) y
  (b) enviar un evento a **un solo** jugador (`marca_actualizada`, `estado_inicial`), acorde a
  `contracts/api.md`; expone también funciones `registrarConexion(playerId)` /
  `liberarConexion(playerId)` que la ruta `stream` usa para mantener `Jugador.conectado`
  actualizado (ver T016) (depende de T011)

**Checkpoint**: La lógica de juego y el canal de tiempo real existen y están probados; las
historias de usuario ahora solo necesitan exponerlos vía API/UI.

---

## Phase 3: User Story 1 - Jugar una partida en modo manual (Priority: P1) 🎯 MVP

**Goal**: Un jugador entra a la sala, selecciona cartones con sus créditos, ve la mesa superior
en vivo, marca manualmente las figuras cantadas en sus cartones, el sistema detecta la victoria,
y puede iniciar otra partida al terminar.

**Independent Test**: Con un solo navegador, unirse a la partida, seleccionar 1 cartón, esperar a
que salgan fichas, marcarlas a mano, comprobar que se declara ganador al completar fila, columna
o diagonal, y pulsar "Jugar de nuevo" para confirmar que se puede volver a jugar (ver
quickstart.md).

### Implementation for User Story 1

- [X] T013 [P] [US1] Implementar `POST /api/game/join` en `app/api/game/join/route.ts` (alta o
  recuperación de jugador vía `lib/game/state.ts`) según `contracts/api.md`
- [X] T014 [P] [US1] Implementar `POST /api/game/select-cards` en
  `app/api/game/select-cards/route.ts` (409 `creditos_insuficientes` si corresponde)
- [X] T015 [P] [US1] Implementar `POST /api/game/mark` en `app/api/game/mark/route.ts` (409
  `figura_no_cantada` si la figura aún no salió, FR-008)
- [X] T016 [US1] Implementar `GET /api/game/stream` (SSE) en `app/api/game/stream/route.ts`:
  registra la conexión en `lib/game/broadcast.ts` (marcando `Jugador.conectado = true`), envía
  `estado_inicial` al conectar, reenvía los eventos del jugador mientras la conexión esté abierta,
  y marca `Jugador.conectado = false` cuando la conexión se cierra (depende de T012, T013)
- [X] T017 [P] [US1] Implementar `POST /api/game/restart` en `app/api/game/restart/route.ts`:
  dispara la transición `finalizada → espera` en `lib/game/state.ts` (FR-016); responde 409
  `partida_no_finalizada` si la partida no está en `finalizada` (depende de T011)
- [X] T018 [P] [US1] Crear `components/loteria/MesaSuperior.tsx`: lista de fichas cantadas con
  ícono + `aria-label` por figura (Principio II de la constitución)
- [X] T019 [P] [US1] Crear `components/loteria/SelectorDeCartones.tsx`: muestra los 10 cartones,
  deshabilita los que no alcanzan los créditos restantes, botones operables por teclado
- [X] T020 [US1] Crear `components/loteria/Carton.tsx`: cuadrícula 4x4 con cada celda como
  `<button aria-label={figura.nombre}>`, marca manual al hacer clic llamando a
  `POST /api/game/mark`, indicador de "marcada" no dependiente solo del color; envolver el
  componente en `React.memo` (justificación de rendimiento del Constitution Check en plan.md,
  Principio III) para evitar re-render de cartones no afectados por cada ficha cantada (depende
  de T015)
- [X] T021 [P] [US1] Crear `components/loteria/AnuncioGanador.tsx`: overlay accesible
  (`role="alert"`) que anuncia ganador(es) o "sin ganador" al finalizar la partida, con un botón
  "Jugar de nuevo" que invoca `POST /api/game/restart` (FR-016)
- [X] T022 [US1] Reescribir `app/page.tsx`: generar/recuperar `playerId` en `sessionStorage`,
  llamar `join`, abrir `EventSource` a `/api/game/stream`, mantener el estado del jugador con
  `useReducer` a partir de los eventos SSE, y renderizar `MesaSuperior` + un contador de créditos
  restantes **visible en todo momento** (no solo dentro de `SelectorDeCartones`, para cumplir
  SC-005 también durante `en_curso`) + `SelectorDeCartones` + `Carton` por cada cartón
  seleccionado + `AnuncioGanador` (depende de T013, T016, T017, T018, T019, T020, T021)
- [X] T023 [US1] Manejar en el cliente los errores 409 de `select-cards`, `mark` y `restart` con
  mensajes visibles y accesibles (ej. `aria-live="polite"`) en `app/page.tsx`

**Checkpoint**: User Story 1 completamente funcional y probable de forma independiente (incluso
con un solo jugador), incluyendo poder jugar una segunda partida.

---

## Phase 4: User Story 2 - Alternar entre marcado manual y automático (Priority: P2)

**Goal**: El jugador puede activar un switch para que sus cartones se marquen solos cuando salga
una figura que tengan, y desactivarlo para volver al marcado manual.

**Independent Test**: Con una partida en curso (US1 ya funcionando), activar el switch y verificar
que el 100% de las figuras cantadas presentes en sus cartones se marcan sin clic (SC-003);
desactivarlo y verificar que vuelve a requerir clic (ver quickstart.md).

### Implementation for User Story 2

- [X] T024 [P] [US2] Implementar `POST /api/game/mode` en `app/api/game/mode/route.ts` (persiste
  el modo del jugador en `lib/game/state.ts`)
- [X] T025 [US2] En `lib/game/state.ts`: al cantarse una figura, si el modo del jugador es
  `"automatico"`, marcar automáticamente las celdas coincidentes de sus `CartonEnJuego` y emitir
  `marca_actualizada` igual que en el marcado manual (depende de T011, T012, T024)
- [X] T026 [P] [US2] Crear `components/loteria/ModoSwitch.tsx`: toggle accesible
  (`role="switch"`, `aria-checked`) entre modo manual y automático
- [X] T027 [US2] Integrar `ModoSwitch` en `app/page.tsx`, llamando a `POST /api/game/mode` al
  cambiar y reflejando el modo recibido en `estado_inicial`/eventos posteriores (depende de T022,
  T024, T026)

**Checkpoint**: User Stories 1 y 2 funcionan juntas de forma independiente.

---

## Phase 5: User Story 3 - Partida multijugador sincronizada (Priority: P3)

**Goal**: Varios jugadores comparten la misma mesa superior en tiempo real, cada uno ve solo sus
propios cartones, y la partida termina para todos cuando alguien gana.

**Independent Test**: Abrir la misma URL en dos pestañas/dispositivos distintos y seguir el
checklist de verificación manual de `quickstart.md` (sincronización <1s, aislamiento de cartones,
modo automático, reinicio de partida, anuncio de fin a ambos).

### Implementation for User Story 3

- [X] T028 [US3] Revisar `lib/game/broadcast.ts` y las rutas API para confirmar que
  `ficha_cantada`, `partida_estado` y `partida_finalizada` se difunden a **todos** los jugadores
  de la sala, mientras que `marca_actualizada` y `estado_inicial` solo llegan al jugador dueño de
  esas marcas (FR-006, FR-007) — ajustar si algún evento quedó mal dirigido (depende de T012,
  T016, T025)
- [X] T029 [US3] Verificar en `app/page.tsx` que el estado local del jugador (`useReducer`) nunca
  almacena ni renderiza cartones o marcas de otro `playerId` — ni siquiera transitoriamente — y
  que la reconexión de `EventSource` reconstruye el estado completo a partir de `estado_inicial`
  (depende de T022)
- [X] T030 [US3] Ejecutar manualmente el checklist de verificación multijugador de
  `quickstart.md` con dos sesiones simultáneas (incluyendo el reinicio de partida y el modo
  automático) y documentar el resultado (sin código nuevo; valida el trabajo de T011–T029).
  Ejecutado contra un servidor real (`next start`) con dos jugadores vía curl/SSE: ambos
  recibieron la misma secuencia de fichas cantadas en simultáneo, `mark` con figura no cantada
  devolvió 409, seleccionar cartón sin créditos devolvió 409, el modo automático marcó solo
  las coincidencias, se detectó la victoria y `restart` fue rechazado en `en_curso` y aceptado
  en `finalizada`, conservando los créditos del jugador (FR-015). No se probó el caso de empate
  en vivo (queda cubierto por el test unitario de T010).

**Checkpoint**: Las 3 historias de usuario funcionan juntas — la feature está completa para v1.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Mejoras que afectan a toda la feature, no a una historia en particular.

- [X] T031 [P] Pasar `npx next lint` sobre todos los archivos nuevos/modificados y corregir
  hallazgos (Constitución: Stack Tecnológico y Restricciones)
- [X] T032 [P] Revisar responsive de `app/page.tsx` en viewport móvil (apilar mesa superior y
  cartones sin scroll horizontal, Principio II)
- [X] T033 Ejecutar `vitest run` y confirmar que `sorteo.test.ts` y `victoria.test.ts` (incluido
  el caso de empate) pasan

---

## Phase 7: Feedback post-MVP — inicio manual, cuenta regresiva y animación de victoria

**Purpose**: Ajustes pedidos tras probar el MVP: el sorteo arrancaba automáticamente al
seleccionar el primer cartón y salía "demasiado rápido". Se agrega un paso explícito de inicio
con cuenta regresiva, y una animación al ganar (FR-017, FR-018, FR-019 en spec.md).

- [X] T034 En `lib/game/state.ts`: quitar el auto-inicio dentro de `seleccionarCarton`; agregar
  `iniciarSorteo()` que valida `estado === "espera"` y ≥1 cartón seleccionado en la sala, y una
  bandera `cuentaRegresivaActiva` para evitar cuentas regresivas superpuestas
- [X] T035 En `lib/game/state.ts`: `emitirCuentaRegresiva()` — emite `cuenta_regresiva` con
  `segundos: 3, 2, 1` (uno por segundo vía `setTimeout`) y solo entonces llama a la transición
  real a `en_curso` (antes `iniciarPartida()`, ahora disparada al final de la cuenta)
- [X] T036 [P] Implementar `POST /api/game/start` en `app/api/game/start/route.ts`
- [X] T037 [P] Crear `components/loteria/CuentaRegresiva.tsx`: overlay accesible
  (`role="alert"`, `aria-live="assertive"`) con el número grande y una animación de pulso
  (`animate-countdown-pulse`, agregada a `tailwind.config.ts`)
- [X] T038 En `app/page.tsx`: escuchar el evento SSE `cuenta_regresiva`, mostrar
  `CuentaRegresiva` mientras `partidaEstado === "espera"` y ya se pidió iniciar, y agregar el
  botón "Comenzar sorteo" (visible solo si el jugador local ya tiene ≥1 cartón seleccionado)
- [X] T039 [P] En `components/loteria/AnuncioGanador.tsx`: animación de celebración
  (`animate-pop-in` en la tarjeta + emojis con `animate-confetti-fall`) solo cuando el jugador
  local está entre los ganadores (FR-019); sin animación en el caso "no ganaste"/"sin ganador"
- [X] T040 Verificar manualmente contra `next dev` (no solo `next start`) que el flujo completo
  funciona: `join` → `select-cards` → estado se mantiene en `espera` → `POST /api/game/start` →
  `cuenta_regresiva` 3,2,1 → `partida_estado: en_curso`. Esto también sirvió para detectar y
  corregir un bug real de entorno (ver Notes)

**Checkpoint**: El sorteo ya no arranca solo; hay tiempo de preparación visible y victoria con
más impacto visual.

---

## Phase 8: Bugs reportados tras probar — previsualización real y recarga de créditos

**Purpose**: Tres bugs encontrados jugando: (1) el switch de modo automático se veía roto
visualmente, (2) seleccionar un cartón cobraba el crédito al instante e impedía cambiar de
opinión sin quedarse sin créditos, sin previsualizar el contenido del cartón, y (3) los créditos
gastados no se recargaban entre partidas (pedido explícito para esta versión de prueba).

- [X] T041 [P] En `components/loteria/ModoSwitch.tsx`: el knob no tenía posición base (`left`),
  solo `translate-x`, así que nunca llegaba limpio a ningún extremo del track — se agrega
  `left-0.5` como ancla y se ajustan los valores de `translate-x` para que el recorrido sea
  simétrico
- [X] T042 En `lib/game/types.ts` y `lib/game/state.ts`: se separa la **previsualización**
  (`Jugador.cartonesPrevisualizados: number[]`, gratis y libremente editable) de los **cartones
  en juego** (`Jugador.cartones`, comprometidos). `seleccionarCarton` ya no descuenta créditos ni
  crea `CartonEnJuego`; solo topa la previsualización al número de créditos disponibles
- [X] T043 En `lib/game/state.ts`: `iniciarSorteo()` ahora, antes de la cuenta regresiva, convierte
  la previsualización de **cada jugador de la sala** en `cartones` reales, descuenta 1 crédito por
  cartón, y emite el evento privado `cartones_confirmados` a cada uno (FR-004, FR-017)
- [X] T044 En `lib/game/state.ts`: `reiniciarPartida()` ahora recarga `creditos` a 2 para cada
  jugador (antes preservaba el remanente) — decisión explícita para esta versión de prueba
  (FR-015 modificado)
- [X] T045 [P] Corregir `app/api/game/select-cards/route.ts`: seguía devolviendo
  `jugador.cartones` en la respuesta en vez de `jugador.cartonesPrevisualizados` (bug de wiring
  detectado durante la verificación manual de T047, con el cliente siempre mostrando `[]`)
- [X] T046 En `components/loteria/Carton.tsx`: nuevo prop `interactivo` — durante la
  previsualización (`espera`) el cartón se muestra pero sus celdas no son clicables (evita 409
  `figura_no_cantada` sin sentido antes de que exista una mesa superior)
- [X] T047 En `app/page.tsx`: nuevo estado `cartonesPrevisualizados` separado de `cartones`;
  nuevas acciones de reducer `previsualizacion_actualizada` (respuesta de `select-cards`) y
  `cartones_confirmados` (evento SSE nuevo); el grid de cartones renderiza desde la
  previsualización mientras `partidaEstado === "espera"` (con `interactivo={false}`) y desde los
  cartones comprometidos en cualquier otro estado; "Comenzar sorteo" ahora se habilita según
  `cartonesPrevisualizados.length > 0`
- [X] T048 Verificar manualmente contra `next dev` con curl/SSE: previsualizar 2 cartones sin que
  bajen los créditos, que un 3ro se rechace, deseleccionar y previsualizar uno distinto (cambio de
  opinión libre), `POST /api/game/start` descontando recién ahí y emitiendo
  `cartones_confirmados`, y `POST /api/game/restart` recargando a 2 créditos tras finalizar

**Checkpoint**: previsualizar cartones es gratis y reversible; los créditos solo se comprometen
al comenzar el sorteo; cada partida nueva arranca con 2 créditos frescos; el switch de modo se ve
bien en ambos estados.

---

## Phase 9: Onboarding con personajes ilustrados y registro "soft" de nombre

**Purpose**: Se agregaron 4 ilustraciones (`public/{ninio_bienvenida,abuela_reglas,abuelo_pierde,
familia_gana}.png`) y se pidió un flujo de bienvenida completo para nuevos jugadores: nombre
(soft, sin base de datos) → reglas con la abuela → simulación de jugar/ganar/perder → aviso de
2 créditos de bienvenida → pantalla de juego. Además, reacciones ilustradas al ganar/perder una
partida real, y un roster visible de quién más está jugando (FR-020 a FR-023).

- [X] T049 [P] En `lib/game/types.ts`: `Jugador.nombre: string | null` y el tipo `JugadorSala`
  (proyección pública mínima para el roster)
- [X] T050 [P] Crear `lib/game/frasesAbuelo.ts`: set de dichos venezolanos sobre perder +
  `fraseAbueloAleatoria()`
- [X] T051 En `lib/game/state.ts`: `asignarNombre(playerId, nombre)` (registro soft, recorta a 20
  caracteres, rechaza vacío) y `obtenerRosterSala()`; difunde `sala_jugadores` a toda la sala en
  cada registro; `estadoInicialParaJugador` ahora incluye `salaJugadores`
- [X] T052 [P] Implementar `POST /api/game/name` en `app/api/game/name/route.ts`
- [X] T053 [P] Crear `components/loteria/ListaJugadores.tsx`: lista de nombres registrados,
  visible para toda la sala
- [X] T054 En `components/loteria/AnuncioGanador.tsx`: mostrar `familia_gana.png` + felicitación
  cuando el jugador local gana, o `abuelo_pierde.png` + una frase aleatoria de
  `frasesAbuelo.ts` cuando no gana (FR-019, FR-023)
- [X] T055 [P] Crear el wizard de onboarding en `components/onboarding/`: `PantallaBienvenida.tsx`
  (niño + formulario de nombre), `PantallaReglas.tsx` (abuela + reglas), `SimulacionJuego.tsx`
  (4 pasos con botones Atrás/Siguiente, reutilizando `MesaSuperior`/`Carton` con datos de
  ejemplo — no conectados a una partida real), `MensajeCreditos.tsx`, y `Onboarding.tsx` como
  orquestador de los 4 pasos (FR-020, FR-021, FR-022)
- [X] T056 En `app/page.tsx`: estado `onboardingCompleto` leído de `sessionStorage` en un
  `useEffect` (evita mismatch de hidratación); se muestra `Onboarding` como overlay mientras sea
  `false`; al completarlo se graba la bandera en `sessionStorage` (FR-023); nuevo estado
  `salaJugadores` + listener SSE `sala_jugadores` + `ListaJugadores` en el header
- [X] T057 Verificar manualmente contra `next dev`: `POST /api/game/name` registra y difunde el
  roster completo a todos los jugadores conectados por SSE en tiempo real; nombre vacío/solo
  espacios se rechaza (409); `next build`, `tsc` y `next lint` limpios

**Checkpoint**: nuevos jugadores pasan por nombre → reglas → simulación → aviso de créditos antes
de llegar al juego (una sola vez por sesión de navegador); perder y ganar ahora tienen reacciones
ilustradas distintas; se ve quién más está jugando en la sala.

---

## Phase 10: Panel lateral de sala + cartones exclusivos (sin turnos)

**Purpose**: Dos pedidos relacionados: (1) un panel visible con quién está jugando y cuántos
cartones tiene cada uno, y (2) los cartones dejan de ser compartidos — cada uno solo lo puede
tener un jugador a la vez en la sala. Se resolvió sin turnos: "primero en tomarlo, se lo lleva"
en tiempo real (FR-024, research.md Decisión 6).

- [X] T058 [P] En `lib/game/types.ts`: `JugadorSala.cantidadCartones` y el nuevo tipo
  `CartonOcupado`
- [X] T059 En `lib/game/state.ts`: `obtenerRosterSala()` ahora incluye `cantidadCartones`;
  nueva `obtenerCartonesOcupados()` (unión de previsualizados + comprometidos de toda la sala);
  `emitirEstadoSala()` difunde ambos juntos como un solo evento `sala_estado`
- [X] T060 En `lib/game/state.ts`: `seleccionarCarton` rechaza con `carton_ocupado` si otro
  jugador ya tiene ese cartón previsualizado o comprometido; `emitirEstadoSala()` se llama tras
  cada cambio de previsualización, al comprometer cartones en `iniciarSorteo`, y al limpiar todo
  en `reiniciarPartida`
- [X] T061 [P] En `components/loteria/SelectorDeCartones.tsx`: nuevo prop `cartonesOcupados` —
  los cartones tomados por otro jugador se deshabilitan y muestran "Tomado: {nombre}"
- [X] T062 [P] Reescribir `components/loteria/ListaJugadores.tsx` como panel lateral
  (`<aside>`): nombre + cantidad de cartones por jugador
- [X] T063 En `app/page.tsx`: nuevo estado `cartonesOcupados`; se reemplaza el evento/acción
  `sala_jugadores` por `sala_estado` (jugadores + ocupación juntos); mensajes de error más
  específicos para `carton_ocupado`/`creditos_insuficientes`; layout de dos columnas
  (`lg:flex-row`) con `ListaJugadores` como panel a la derecha en pantallas grandes
- [X] T064 Verificar manualmente contra `next dev` con dos jugadores reales por curl/SSE: el
  segundo jugador que intenta tomar un cartón ya previsualizado por el primero recibe 409
  `carton_ocupado`; el evento `sala_estado` llega a todos con el roster y la ocupación
  actualizados en tiempo real

**Checkpoint**: los 10 cartones son un recurso único por sala; cualquiera ve al instante qué
cartones siguen libres y quién más está jugando, sin necesidad de turnos ni temporizadores.

---

## Phase 11: Pulido de UX (mobile), notificaciones, identidad y salida de partida

**Purpose**: Ronda de correcciones reportadas jugando en el celular real: scroll excesivo,
errores que quedaban pegados en pantalla, tamaños inconsistentes, espacio muerto por bugs de
layout, y dos pedidos nuevos de producto (logo propio, cierre de partida con contenido cultural).
Se agrupan acá porque se implementaron sin pasar por `/sd3-engineer-tasks` en su momento — esta
fase las deja trazables retroactivamente (detectado por `/sd3-qa-analyze`).

- [X] T065 [P] `components/loteria/MesaSuperior.tsx` no renderiza nada mientras
  `figurasCantadas.length === 0` — evita el bloque vacío "Fichas cantadas (0)" antes de empezar
- [X] T066 [P] Crear `components/loteria/UltimasFichas.tsx`: barra flotante fija arriba de la
  pantalla con las últimas 3 fichas cantadas (ícono + nombre), visible mientras
  `figurasCantadas.length > 0`, para no tener que scrollear a la mesa superior mientras se marca
- [X] T067 [P] Crear `components/loteria/NotificacionError.tsx`: toast flotante para
  `estado.error`, se autodescarta a los 4000ms (`setTimeout` + `onDesaparecer`); corrige que la
  acción `clear_error` del reducer existiera desde antes pero nunca se llamara — el error
  quedaba pegado en pantalla para siempre
- [X] T068 **[Corrige FR-009]** En `lib/game/state.ts`: `cambiarModo()` ahora rechaza con
  `partida_no_en_espera` si `Partida.estado !== "espera"`, en vez de aceptar el cambio siempre;
  `app/api/game/mode/route.ts` devuelve 409 en ese caso. Antes la restricción solo existía en la
  UI (el control se ocultaba fuera de "espera") pero la ruta seguía aceptando el cambio si se
  llamaba directo — inconsistencia real detectada por `/sd3-qa-analyze`, no solo de documentación
- [X] T069 En `app/page.tsx`: `ModoSwitch` se movió arriba del todo dentro del bloque de
  `espera` (antes del selector de cartones) y ya no se renderiza fuera de ese estado;
  `cambiarModo` en el cliente pasa de actualización optimista a esperar la confirmación del
  servidor antes de reflejar el nuevo modo, y muestra un mensaje claro si la partida ya comenzó
- [X] T070 [P] En `components/loteria/SelectorDeCartones.tsx`: la grilla pasa de
  `flex flex-wrap` (ancho variable por botón) a `grid grid-cols-2 sm:grid-cols-5 w-full` — los
  10 cartones quedan del mismo tamaño, centrados, y usan todo el ancho del contenedor disponible
- [X] T071 En `app/page.tsx`: corregido bug de layout donde el panel principal tenía `flex-1`
  dentro de un contenedor con `min-h-screen`, estirándose a toda la altura de pantalla en mobile
  y dejando espacio vacío debajo del contenido — `flex-1` ahora es `lg:flex-1` (solo aplica en el
  layout de escritorio, donde sí hace falta al lado del panel de jugadores); grilla de cartones
  en juego con `justify-center`; botón "Comenzar sorteo" con `self-center`
- [X] T072 [P] En `app/page.tsx`: el panel de jugadores (`ListaJugadores`) se oculta en mobile
  (`hidden lg:block`) y se reemplaza por un botón compacto "🎴 {cantidad}" en el header
  (`lg:hidden`) que abre un popup centrado (overlay + botón "Cerrar") con el mismo contenido —
  ahorra espacio vertical en pantallas chicas
- [X] T073 [P] Rename global "Lotería de Animalitos" → "Lotería" en toda la UI (header,
  onboarding) y en los títulos de los 8 documentos de `specs/001-loteria-animalitos/` (pedido
  explícito de producto; se conserva el nombre de la carpeta/rama como identificador interno)
- [X] T074 [P] Agregar `public/logo_loteria.png` (logo tipo madera) y usarlo en el header de
  `app/page.tsx` vía `next/image`, reemplazando el texto "Lotería"; header rediseñado en dos
  filas (logo arriba, créditos/botón de sala abajo) para que el logo quede centrado en cualquier
  ancho de pantalla sin lógica distinta por breakpoint
- [X] T075 **[FR-025]** Crear `components/loteria/PantallaCultural.tsx`: pantalla de cierre con
  `abuela_reglas.png` y un texto breve sobre el origen de la lotería en Venezuela, con un botón
  secundario "Jugar de nuevo"; en `components/loteria/AnuncioGanador.tsx` se agrega el botón
  "Salir" (junto a "Jugar de nuevo") que la dispara; en `app/page.tsx` nuevo estado local
  `salioDeLaPartida` con un `useEffect` que lo resetea si otro jugador reinicia la partida
  mientras el jugador actual está en la pantalla cultural
- [X] T076 Verificar `tsc`, `next lint`, `vitest run` y `next build` limpios tras toda la ronda;
  confirmar contra el servidor que `POST /api/game/mode` devuelve 409 `partida_no_en_espera`
  cuando se llama con la partida `en_curso`

**Checkpoint**: la app se usa cómodo en celular real sin scroll excesivo ni espacio muerto; los
errores ya no quedan pegados; el modo de marcado queda realmente fijo una vez que arranca el
sorteo (no solo en la UI); terminar una partida ofrece salida con contenido cultural además de
jugar de nuevo; identidad visual con logo propio.

---

## Phase 12: Premio en créditos al ganar (FR-026)

**Purpose**: Probado en producción (Render) con 4 sesiones simultáneas, salió un empate real
entre 2 jugadores — a partir de ahí se decidió el mecanismo de premio: el ganador (o los
ganadores, si empatan) se lleva créditos del pozo total de cartones en juego esa partida, dividido
en partes iguales si hay empate, con el resto sin repartir si la división no es exacta.

- [X] T077 [P] En `lib/game/types.ts`: `Partida.premioTotal` y `Partida.premioPorGanador`
  (ambos en `0` hasta que la partida termina con al menos un ganador)
- [X] T078 En `lib/game/state.ts`: `finalizarPartida()` calcula el pozo (suma de
  `cartones.length` de todos los jugadores de la sala), lo divide entre los jugadores ganadores
  **únicos** (`Math.floor`, sin repartir el resto), suma el premio a `jugador.creditos` de cada
  ganador, y le emite `creditos_actualizados` de forma privada; el evento `partida_finalizada`
  ahora viaja con `premioTotal` y `premioPorGanador`
- [X] T079 **[Corrige FR-015]** En `lib/game/state.ts`: `reiniciarPartida()` deja de pisar
  `creditos` a 2 siempre — ahora es `Math.max(creditos, 2)`, así el piso de "siempre se puede
  seguir jugando" se mantiene pero un premio ganado no se pierde al reiniciar; emite
  `creditos_actualizados` a cada jugador con su saldo final
- [X] T080 [P] En `app/page.tsx`: nuevo estado `premioPorGanador`; nueva acción de reducer
  `creditos_actualizados` (listener SSE nuevo) que actualiza `estado.creditos` sin que el
  jugador tenga que hacer una acción propia; `partida_finalizada`/`estado_inicial` ahora
  incluyen el premio
- [X] T081 [P] En `components/loteria/AnuncioGanador.tsx`: nuevo prop `premioPorGanador` —
  muestra "Te llevaste X créditos" (o el mensaje de empate con la cantidad de ganadores) cuando
  el jugador local ganó y hubo premio
- [X] T082 Verificar manualmente contra `next dev` con dos jugadores reales en modo automático:
  premio repartido correctamente en un empate real (`ganadores.length` > 1 con distintos
  `jugadorId`), y que el saldo por encima de 2 **se conserva** después de `POST /api/game/restart`
  (antes se perdía, ver T079)

**Checkpoint**: ganar una partida ahora tiene una recompensa real en créditos; perder no
descuenta nada extra; el saldo ganado sobrevive a reiniciar la partida.

---

## Phase 13: Catálogo de figuras más grande y cartones menos correlacionados

**Purpose**: El producto reportó, jugando en real, que sentía que siempre ganaban los mismos
cartones. Causa raíz encontrada: solo 20 figuras + generación de cartones por rotación simple
dejaba cartones vecinos con hasta 13/16 figuras repetidas entre sí. Se pidió además más variedad
temática (frutas, vegetales, partes del cuerpo, utensilios de cocina, prendas de vestir,
electrónicos, cosas de la casa, más animales).

- [X] T083 [P] En `lib/game/types.ts`: `Categoria` gana 7 valores nuevos (`fruta`, `vegetal`,
  `cuerpo`, `cocina`, `ropa`, `electronico`, `hogar`)
- [X] T084 [P] En `lib/game/figuras.ts`: catálogo ampliado de 20 a 56 figuras, agrupado por
  categoría con comentarios; se conservan los 20 ids originales sin cambios (nada que dependía
  de ellos se rompe)
- [X] T085 En `lib/game/cartones.ts`: la generación de los 10 cartones pasa de rotación simple
  (`offset = índice * 3`) a un mezclado Fisher-Yates con PRNG sembrado por cartón (`mulberry32`,
  semilla = `id`) — sigue siendo 100% determinista, pero reduce el solapamiento promedio entre
  pares de cartones de ~13/16 (81%) a ~4.6/16 (29%), medido con un script puntual (research.md,
  Decisión 8)
- [X] T086 Verificar `tsc`, `next lint`, `vitest run` y `next build` limpios; confirmar con un
  script ad-hoc que ningún cartón tiene figuras repetidas internamente (invariante de
  data-model.md) y que el catálogo total sigue siendo ≥16 figuras

**Checkpoint**: 56 figuras variadas en juego; los 10 cartones comparten mucho menos entre sí, por
lo que ya no debería sentirse que siempre ganan los mismos.

---

## Phase 14: "Todos listos" — arranque del sorteo requiere confirmación de cada participante

**Purpose**: El producto reportó que, con la mecánica anterior (`POST /api/game/start`), un solo
jugador podía arrancar el sorteo para toda la sala sin que el resto hubiera terminado de elegir
sus cartones — sensación de sala real, pero injusta para quien todavía estaba decidiendo.
Reemplaza esa acción única por una confirmación individual ("Estoy listo") por participante, con
un contador visible de cuántos faltan (FR-017, `[Modificado]`).

- [X] T087 [P] En `lib/game/types.ts`: agregar `listo: boolean` a `Jugador` y a `JugadorSala`
- [X] T088 En `lib/game/state.ts`: `unirseJugador` inicializa `listo: false`; `obtenerRosterSala`
  incluye `listo`; `seleccionarCarton` resetea `listo = false` en ambas ramas
  (seleccionar/deseleccionar); `reiniciarPartida` resetea `listo = false` para todos
- [X] T089 En `lib/game/state.ts`: eliminar `iniciarSorteo()`; agregar `jugadoresParticipantes()`
  (jugadores con `cartonesPrevisualizados.length > 0`), `marcarListo(playerId, listo)` (valida
  `partida.estado === "espera"` y que el jugador tenga cartones previsualizados; actualiza
  `listo`, emite `sala_estado`, y dispara `comenzarSorteoAhora()` si todos los participantes ya
  están listos) y la función privada `comenzarSorteoAhora()` (convierte previsualizaciones en
  cartones en juego, descuenta créditos, resetea `listo`, y arranca la cuenta regresiva)
- [X] T090 [P] Eliminar `app/api/game/start/route.ts`; crear `app/api/game/ready/route.ts` que
  llama a `marcarListo` y devuelve `{ listo, listos, totalParticipantes }` (409 con el `error` de
  `marcarListo` si falla)
- [X] T091 En `app/page.tsx`: eliminar el callback `comenzarSorteo`; agregar `marcarListo` (POST a
  `/api/game/ready`) y las variables derivadas `miEntradaEnSala`, `yoListo`, `participantes`,
  `cantidadListos`, `faltanPorConfirmar` (todas derivadas de `estado.salaJugadores`, sin nuevo
  estado de reducer); reemplazar el botón "Comenzar sorteo" por un toggle "Estoy listo" con texto
  "X de Y listos — falta: ..." (`aria-live="polite"`)
- [X] T092 Verificar `tsc`, `next lint` y `vitest run` limpios; verificar manualmente con 2
  jugadores vía curl contra un `next dev` aislado: P1 se marca listo solo → la partida sigue en
  `espera` (`listos: 1, totalParticipantes: 2`); P2 también se marca listo → arranca la cuenta
  regresiva automáticamente y, tras 3s, `partidaEstado` pasa a `en_curso`

**Checkpoint**: nadie puede arrancar el sorteo por el resto de la sala; el sorteo arranca solo
cuando todos los que eligieron cartones confirmaron estar listos, con visibilidad de quién falta.

---

## Phase 15: Bug — nombre "fantasma" tras reiniciar el servidor en la misma pestaña

**Purpose**: El producto reportó que, al reiniciar el proyecto y recargar en la misma pestaña del
navegador, el nombre del jugador "se borraba" y el botón "Estoy listo" no reflejaba nada
visualmente. Causa raíz: el estado del servidor vive solo en memoria (FR-020) — al reiniciar,
`unirseJugador` crea un `Jugador` nuevo con `nombre: null` para ese `playerId`, pero la bandera
`loteria-onboarding-completo` en `sessionStorage` del navegador sigue en `"true"` de la sesión
anterior, así que el `Onboarding` (único flujo que llama `POST /api/game/name`) nunca se vuelve a
mostrar. Como `obtenerRosterSala()` filtra a los jugadores sin nombre, ese jugador queda invisible
en `salaJugadores` para siempre en esa pestaña — su propio `yoListo` en el cliente nunca puede
calcularse (FR-017, FR-023).

- [X] T093 [P] En `app/api/game/join/route.ts`: incluir `nombre: jugador.nombre` en la respuesta
- [X] T094 En `app/page.tsx`: tras `POST /api/game/join`, derivar `onboardingCompleto` del
  `nombre` que devuelve el servidor (no solo de la bandera de `sessionStorage`); si el servidor
  no tiene nombre para ese `playerId`, limpiar la bandera vieja y forzar que el onboarding se
  vuelva a mostrar
- [X] T095 Verificar `tsc` y `next lint` limpios; reproducir el bug con curl contra un `next dev`
  aislado: registrar nombre, reiniciar el servidor, volver a llamar `join` con el mismo
  `playerId` y confirmar que la respuesta trae `"nombre": null` (la señal que el cliente usa para
  re-mostrar el onboarding)

**Checkpoint**: un reinicio del servidor durante una sesión de navegador ya no deja a un jugador
con nombre "fantasma" — el cliente detecta la inconsistencia contra la verdad del servidor y le
vuelve a pedir el nombre.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sin dependencias — puede iniciar de inmediato
- **Foundational (Phase 2)**: depende de Setup — bloquea las 3 historias de usuario
- **User Story 1 (Phase 3)**: depende de Foundational
- **User Story 2 (Phase 4)**: depende de Foundational y de las rutas/componentes de US1 (agrega
  el switch sobre la UI ya creada en T022)
- **User Story 3 (Phase 5)**: depende de Foundational y de US1/US2 ya implementadas, porque
  verifica el comportamiento multijugador de la infraestructura que ambas usan
- **Polish (Phase 6)**: depende de que las historias que se quieran entregar estén completas

### Parallel Opportunities

- T002 y T003 en paralelo (Setup)
- T004, T005 en paralelo; T006 después de T005 (Foundational)
- T009 y T010 en paralelo entre sí, cada uno tras su implementación correspondiente
- T013, T014, T015, T017 en paralelo (archivos de ruta distintos); T016 después de T013
- T018, T019, T021 en paralelo; T020 puede avanzar en paralelo pero su integración con `mark`
  depende de T015
- T031 y T032 en paralelo (Polish)

---

## Parallel Example: User Story 1

```bash
# Rutas API de US1 en paralelo (archivos distintos, sin dependencias entre sí):
Task: "Implementar POST /api/game/join en app/api/game/join/route.ts"
Task: "Implementar POST /api/game/select-cards en app/api/game/select-cards/route.ts"
Task: "Implementar POST /api/game/mark en app/api/game/mark/route.ts"
Task: "Implementar POST /api/game/restart en app/api/game/restart/route.ts"

# Componentes de UI de US1 en paralelo:
Task: "Crear components/loteria/MesaSuperior.tsx"
Task: "Crear components/loteria/SelectorDeCartones.tsx"
Task: "Crear components/loteria/AnuncioGanador.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Completar Phase 1: Setup
2. Completar Phase 2: Foundational (crítico — bloquea todas las historias)
3. Completar Phase 3: User Story 1
4. **Detenerse y validar**: probar User Story 1 de forma independiente (un solo jugador,
   incluyendo reiniciar una partida)
5. Con esto ya hay un juego de lotería jugable de punta a punta, aunque sea con un solo jugador
   manual — es el MVP real de esta feature.

### Incremental Delivery

1. Setup + Foundational → base lista
2. + User Story 1 → probar independientemente → demo (MVP)
3. + User Story 2 → probar independientemente → demo (switch manual/automático)
4. + User Story 3 → validar con dos sesiones → demo (multijugador real)
5. Cada historia agrega valor sin romper la anterior

---

## Notes

- [P] = archivos distintos, sin dependencias pendientes entre sí
- [US1]/[US2]/[US3] = trazabilidad directa a las historias de usuario de `spec.md`
- `lib/game/state.ts` y `lib/game/broadcast.ts` (Foundational) son los archivos que se tocan desde
  más de una historia de usuario (T011/T012 se crean en Foundational; T017 y T025 los extienden en
  US1/US2; T028 los verifica en US3) — evitar tocarlos en paralelo con otras tareas que también
  los modifiquen
- Commitear después de cada tarea o grupo lógico de tareas
- Detenerse en cada checkpoint para validar la historia de forma independiente antes de seguir
- **Bug de entorno encontrado y corregido durante T040**: en `next dev`, cada Route Handler puede
  compilarse como una instancia de módulo separada, así que una variable `let` a nivel de módulo
  en `lib/game/state.ts`/`broadcast.ts` no era un singleton real entre rutas distintas (p. ej.
  `/join` y `/select-cards` veían copias diferentes de `partida`). Se corrigió anclando ese
  estado a `globalThis` (ver research.md, Decisión 2). Si se toca ese patrón en el futuro, probar
  siempre contra `next dev`, no solo `next start` — el bug no se manifestaba en producción.
