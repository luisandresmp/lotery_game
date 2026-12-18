# Data Model: Lotería Multijugador

Todos los tipos viven en `lib/game/types.ts`. El estado descrito aquí existe únicamente en
memoria del servidor (ver research.md, Decisión 2) y se proyecta al cliente vía el stream SSE.

## Figura

Representa un ícono cantable. Catálogo fijo definido en `lib/game/figuras.ts`.
**[Modificado]** Ampliado de 20 a 56 figuras para dar más variedad y reducir la superposición
entre cartones (ver research.md, Decisión 8): animales, objetos, herramientas, plantas,
deportes, frutas, vegetales, partes del cuerpo, utensilios de cocina, prendas de vestir,
elementos electrónicos, cosas de la casa, y otros íconos típicos venezolanos.

| Campo | Tipo | Notas |
|-------|------|-------|
| `id` | `string` | Identificador estable, ej. `"chivo"`, `"machete"`. |
| `nombre` | `string` | Nombre visible y usado como `aria-label` (Principio II). |
| `categoria` | `"animal" \| "objeto" \| "herramienta" \| "planta" \| "deporte" \| "otro" \| "fruta" \| "vegetal" \| "cuerpo" \| "cocina" \| "ropa" \| "electronico" \| "hogar"` | Solo informativo/agrupación visual — no afecta la lógica de juego. |
| `icono` | `string` (emoji) | Un solo emoji como representación visual; evita mantener a mano paths SVG propensos a errores de tipeo (Principio I). El nombre accesible sigue siendo `nombre`, no el emoji. |

**Validación**: el catálogo total MUST tener al menos tantas figuras distintas como la mayor
cantidad de celdas únicas usada por cualquier cartón (ver Cartón, regla de no-repetición), para
que cada cartón pueda tener sus 16 figuras sin duplicados internos.

## Cartón

Una de las 10 plantillas fijas de cuadrícula 4x4. Catálogo fijo definido en `lib/game/cartones.ts`.

| Campo | Tipo | Notas |
|-------|------|-------|
| `id` | `number` (1–10) | Identifica la plantilla, no una instancia por jugador. |
| `celdas` | `FiguraId[16]` | Disposición fija (índices 0–15 → fila 0–3, columna 0–3). **[Modificado]** Se genera con un mezclado Fisher-Yates sembrado por `id` del cartón (`mulberry32`), no por rotación simple — ver research.md, Decisión 8. Sigue siendo determinista: mismos 10 cartones siempre. |

**Validación**: dentro de un mismo cartón, las 16 figuras MUST ser todas distintas (sin
repetición interna) para que el patrón de victoria (fila/columna/diagonal) sea siempre
alcanzable de forma no trivial. El mezclado sembrado lo garantiza igual que la rotación anterior
(toma los primeros 16 elementos de una permutación del catálogo completo, sin repetidos).

**Nota de exclusividad [Modificado, FR-024]**: a diferencia de una versión anterior de este
documento, un mismo `Cartón` (ej. id=3) **NO** puede estar en uso por más de un jugador a la vez
en la misma sala — es un recurso único, sin turnos: el primero en previsualizarlo se lo queda
hasta que lo suelte o comprometa (ver `CartonOcupado` más abajo y research.md, Decisión 6). El
progreso de marcado sigue sin vivir en el `Cartón` en sí, sino en `CartonEnJuego` (ver abajo),
que es por-jugador — la exclusividad y el marcado son conceptos distintos aunque relacionados.

## CartonEnJuego

Instancia de un `Cartón` en poder de un `Jugador` dentro de la `Partida` actual.

| Campo | Tipo | Notas |
|-------|------|-------|
| `cartonId` | `number` | Referencia al `Cartón` (1–10). |
| `marcas` | `boolean[16]` | Estado de marcado por celda, inicia todo en `false`. |

## Jugador

| Campo | Tipo | Notas |
|-------|------|-------|
| `id` | `string` (UUID de cliente) | Ver research.md, Decisión 5. |
| `nombre` | `string \| null` | `null` hasta que el jugador pasa por el registro "soft" del onboarding (`POST /api/game/name`, FR-020). Solo en memoria, nunca en base de datos. |
| `creditos` | `number` | Inicia en `2` (FR-003). No baja de 0. Nunca queda por debajo de 2 al empezar una partida nueva, pero puede subir por encima de 2 y quedarse ahí si el jugador ganó un premio (FR-015/FR-026, versión de prueba). |
| `modo` | `"manual" \| "automatico"` | Inicia en `"manual"`. **[Modificado]** Solo se puede cambiar mientras `Partida.estado === "espera"` (FR-009) — `cambiarModo()` en `lib/game/state.ts` valida esto server-side, no solo la UI. |
| `cartonesPrevisualizados` | `number[]` | IDs de cartón que el jugador está considerando mientras la partida está en `"espera"`. Gratis y libremente editable (FR-002); no descuenta créditos. Solo tiene sentido durante `"espera"`. |
| `cartones` | `CartonEnJuego[]` | Cartones **en juego** reales, con sus marcas. Vacío hasta que se confirma el sorteo (FR-004, FR-017) y `cartonesPrevisualizados` se convierte en `cartones`. |
| `listo` | `boolean` | **[Nuevo, FR-017]** `true` si el jugador confirmó "Estoy listo" para arrancar el sorteo. Inicia en `false`; vuelve a `false` cada vez que cambia `cartonesPrevisualizados` (agrega o quita un cartón, ver `seleccionarCarton` en `lib/game/state.ts`), cuando el jugador se marca `saltaRonda`, o al reiniciar la partida (`POST /api/game/restart`). Solo tiene sentido mientras `Partida.estado === "espera"`. |
| `saltaRonda` | `boolean` | **[Nuevo]** `true` si el jugador pulsó "Me salto esta ronda" (`POST /api/game/skip-round`): queda explícitamente fuera de la partida en preparación y **no** bloquea el arranque automático del resto. Inicia en `false`; se libera cualquier `cartonesPrevisualizados` al ponerse en `true`. Vuelve a `false` si el jugador elige un cartón (`seleccionarCarton`), al arrancar el sorteo (`comenzarSorteoAhora`) y al reiniciar la partida. Solo tiene sentido mientras `Partida.estado === "espera"`. |
| `conectado` | `boolean` | `false` mientras la conexión SSE está caída (edge case de desconexión). Lo actualiza la propia ruta `GET /api/game/stream` al abrir/cerrar la conexión (ver contracts/api.md). Un jugador con `conectado === false` deja de contar para la compuerta de "todos listos". |

**Regla de previsualización → compromiso de créditos**: agregar un cartón a
`cartonesPrevisualizados` requiere `cartonesPrevisualizados.length < creditos` **y** que ningún
otro `Jugador` de la sala ya tenga ese `cartonId` en su propio `cartonesPrevisualizados` o
`cartones` (FR-024, exclusividad — ver `CartonOcupado` más arriba); no toca `creditos` ni
`cartones` todavía, se pone `listo = false` (si estaba en `true`), y se puede deshacer libremente
(`deseleccionar`), liberando el cartón al instante para el resto de la sala.

**[Modificado, FR-017] Regla de "todos listos" → compromiso de créditos**: ya no hay una acción
única de "Comenzar sorteo". La compuerta mira a los **jugadores de la ronda**: todos los
`Jugador` con `conectado === true`, `nombre !== null` y `saltaRonda === false`
(`jugadoresDeLaRonda()` en `lib/game/state.ts`). `comenzarSorteoAhora()` corre automáticamente
(sin que nadie tenga que hacer un clic extra) en cuanto:

- hay al menos un cartón previsualizado entre los jugadores de la ronda (no se arranca una
  partida vacía), **y**
- **todos** los jugadores de la ronda tienen `cartonesPrevisualizados.length > 0` **y**
  `listo === true`.

Es decir: un jugador conectado que todavía no eligió cartones (o los eligió pero no se marcó
listo) mantiene la sala en `"espera"` hasta que termine de elegir y se marque listo, **o** pulse
"Me salto esta ronda" (`POST /api/game/skip-round`, ver contracts/api.md). Antes la compuerta
solo miraba a los que ya habían previsualizado un cartón, así que un jugador que aún no había
elegido era invisible y la partida podía arrancar sin esperarlo.

La reevaluación de la compuerta se dispara desde `POST /api/game/ready`, `POST
/api/game/skip-round` y también al desconectarse un jugador (`GET /api/game/stream` al cerrarse),
por si el resto ya estaba listo y solo faltaba quien se fue.

Al arrancar: por cada id en `cartonesPrevisualizados` de cada jugador de la sala, `creditos -= 1`,
se agrega un `CartonEnJuego` a `cartones`, `cartonesPrevisualizados` se vacía, y `listo` y
`saltaRonda` vuelven a `false` para todos (limpio para la siguiente partida). No hay flujo para
"devolver" un crédito por deseleccionar (fuera de alcance: compra de créditos) — pero sí hay una
forma de ganar más, ver FR-026 más abajo.

**[Modificado]** Al volver a `espera` tras `POST /api/game/restart`: `creditos` pasa a
`Math.max(creditos, 2)` — nunca baja de 2 (siempre se puede seguir jugando, versión de prueba),
pero **no pisa** un saldo mayor si el jugador venía de ganar un premio (FR-026); antes se
reiniciaba siempre a 2 en punto, lo que habría vaciado cualquier premio ganado apenas terminada
esa partida. `cartones`, `cartonesPrevisualizados`, `listo` y `saltaRonda` se vacían/resetean
igual — la instancia de `Jugador` se conserva (mismo `id`), solo se resetean estos campos.

## JugadorSala

Proyección pública y mínima de `Jugador`, para mostrar el roster de la sala (FR-020) sin
exponer créditos ni el detalle de sus cartones al resto de los jugadores.

| Campo | Tipo | Notas |
|-------|------|-------|
| `id` | `string` | Mismo `id` que el `Jugador`. |
| `nombre` | `string` | Solo se incluyen en el roster los jugadores con `nombre !== null`. |
| `cantidadCartones` | `number` | `cartonesPrevisualizados.length + cartones.length` del `Jugador` — un solo número que es correcto tanto en `espera` (previsualizando) como en `en_curso`/`finalizada` (comprometidos), porque un cartón nunca está en las dos listas a la vez. |
| `listo` | `boolean` | **[Nuevo, FR-017]** Copia pública de `Jugador.listo`, para que el resto de la sala vea en tiempo real quién ya confirmó y quién falta. |
| `saltaRonda` | `boolean` | **[Nuevo]** Copia pública de `Jugador.saltaRonda`. El cliente descuenta a estos jugadores del conteo "X de Y listos" y no los espera. |

## CartonOcupado

Proyección de a quién pertenece cada cartón ya tomado en la sala (previsualizado o
comprometido), para que el `SelectorDeCartones` pueda mostrar qué cartones siguen libres
(FR-024). Se recalcula como la unión de `cartonesPrevisualizados` + `cartones` de **todos** los
jugadores — no es un campo que se guarde aparte, es una vista derivada del estado de `Jugador`.

| Campo | Tipo | Notas |
|-------|------|-------|
| `cartonId` | `number` | El cartón ocupado. |
| `jugadorId` | `string` | Quién lo tiene. |
| `nombre` | `string` | Nombre para mostrar (ej. "Tomado por María"); `"Alguien"` si el jugador aún no registró nombre. |

## BolsaDeFichas

| Campo | Tipo | Notas |
|-------|------|-------|
| `figurasRestantes` | `FiguraId[]` | Catálogo completo barajado al iniciar la partida; se remueve una al cantarse. |
| `figurasCantadas` | `FiguraId[]` | Orden histórico de lo ya cantado en la partida actual, lo que ve la "mesa superior". |

**Invariante**: `figurasRestantes ∩ figurasCantadas = ∅` y su unión siempre es igual al catálogo
completo — ninguna figura se canta dos veces (Edge Cases, spec.md).

## Partida

| Campo | Tipo | Notas |
|-------|------|-------|
| `id` | `string` | Identifica la sala pública activa. |
| `estado` | `"espera" \| "en_curso" \| "finalizada"` | Ver Transiciones de Estado. |
| `jugadores` | `Jugador[]` | Todos los jugadores conectados a la sala pública. |
| `bolsa` | `BolsaDeFichas` | Solo existe/tiene sentido mientras `estado !== "espera"`. |
| `intervaloSorteoMs` | `number` | Fijo, ej. `4000` (ver research.md — valor por defecto documentado como supuesto en spec.md). |
| `ganadores` | `{ jugadorId: string; cartonId: number; nombre: string }[]` | Vacío hasta `estado === "finalizada"`; puede tener más de un elemento (empate, Edge Cases). |
| `premioTotal` | `number` | `0` hasta `estado === "finalizada"` con `ganadores.length > 0`. Es la suma de `cartones.length` de **todos** los jugadores de la sala en ese momento (FR-026). |
| `premioPorGanador` | `number` | `Math.floor(premioTotal / cantidadDeGanadoresÚnicos)`. El resto de esa división (si no es exacta) no se guarda en ningún lado — "se lo queda la casa", no hay cuenta de banca real. |

### Reparto del premio (FR-026)

Al llamar `finalizarPartida(ganadores)` con `ganadores.length > 0`, antes de emitir el evento
`partida_finalizada`:

1. `premioTotal = Σ cartones.length` de todos los `Jugador` de `partida.jugadores`.
2. `ganadoresÚnicos = jugadores distintos en ganadores` (por si un mismo jugador ganó con más de
   un `CartonEnJuego` propio en el mismo tick — cuenta una sola vez, no se le paga doble).
3. `premioPorGanador = Math.floor(premioTotal / ganadoresÚnicos.length)`.
4. A cada jugador en `ganadoresÚnicos`: `jugador.creditos += premioPorGanador`, y se le emite
   un evento privado `creditos_actualizados` con su nuevo saldo (ver contracts/api.md).

### Transiciones de Estado

```text
espera ──(todos los jugadores de la ronda —conectados, con nombre, sin saltaRonda— tienen
  cartones y listo=true vía POST /api/game/ready, FR-017)──>
  [cuenta regresiva 3-2-1, FR-018] ──(automático tras 3s)──> en_curso
en_curso ──(algún CartonEnJuego completa un patrón)──> finalizada (con ganadores)
en_curso ──(bolsa.figurasRestantes se agota sin ganador)──> finalizada (sin ganadores)
finalizada ──(cualquier jugador llama POST /api/game/restart, FR-016)──> espera
```

La "cuenta regresiva" **no** es un valor propio de `Partida.estado` — durante esos 3 segundos
`estado` sigue siendo `"espera"`; es una secuencia de eventos SSE (`cuenta_regresiva`) más una
bandera interna (`cuentaRegresivaActiva`) que evita que el último `POST /api/game/ready` dispare
dos cuentas regresivas superpuestas (y que bloquea nuevos cambios de `listo`/previsualización
mientras corre). Al llegar a 0, el servidor recién ahí ejecuta la transición real a `en_curso`
(creación de la bolsa, arranque del temporizador de sorteo).

La transición `finalizada → espera` solo puede dispararla explícitamente un jugador vía
`POST /api/game/restart` (ver contracts/api.md) — no ocurre automáticamente por temporizador, para
no obligar a nadie a jugar una partida nueva que no pidió.

Mientras `estado === "en_curso"`, el temporizador del servidor saca una figura de
`bolsa.figurasRestantes`, la mueve a `bolsa.figurasCantadas`, y evalúa el patrón de victoria de
cada `CartonEnJuego` de cada jugador (ver `lib/game/victoria.ts`).

## Patrón de Victoria

Una celda de un `CartonEnJuego` cuenta como "cantada" si su figura ya está en
`bolsa.figurasCantadas`. Un `CartonEnJuego` gana si, para la cuadrícula 4x4 (índices 0–15, fila
= `Math.floor(i/4)`, columna = `i%4`), **todas** las celdas de:

- alguna fila completa (4 posibles), **o**
- alguna columna completa (4 posibles), **o**
- la diagonal principal (0,5,10,15), **o**
- la diagonal secundaria (3,6,9,12)

están marcadas. (Resuelto en Question 1 de clarificación: fila, columna o diagonal.)
