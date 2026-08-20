# Data Model: Lotería de Animalitos Multijugador

Todos los tipos viven en `lib/game/types.ts`. El estado descrito aquí existe únicamente en
memoria del servidor (ver research.md, Decisión 2) y se proyecta al cliente vía el stream SSE.

## Figura

Representa un ícono cantable (animal, objeto, herramienta, planta, deporte u otro típico
venezolano). Catálogo fijo definido en `lib/game/figuras.ts`.

| Campo | Tipo | Notas |
|-------|------|-------|
| `id` | `string` | Identificador estable, ej. `"chivo"`, `"machete"`. |
| `nombre` | `string` | Nombre visible y usado como `aria-label` (Principio II). |
| `categoria` | `"animal" \| "objeto" \| "herramienta" \| "planta" \| "deporte" \| "otro"` | Solo informativo/agrupación visual. |
| `icono` | `string` (emoji) | Un solo emoji como representación visual; evita mantener a mano paths SVG propensos a errores de tipeo (Principio I). El nombre accesible sigue siendo `nombre`, no el emoji. |

**Validación**: el catálogo total MUST tener al menos tantas figuras distintas como la mayor
cantidad de celdas únicas usada por cualquier cartón (ver Cartón, regla de no-repetición), para
que cada cartón pueda tener sus 16 figuras sin duplicados internos.

## Cartón

Una de las 10 plantillas fijas de cuadrícula 4x4. Catálogo fijo definido en `lib/game/cartones.ts`.

| Campo | Tipo | Notas |
|-------|------|-------|
| `id` | `number` (1–10) | Identifica la plantilla, no una instancia por jugador. |
| `celdas` | `FiguraId[16]` | Disposición fija en orden fila-mayor (índices 0–15 → fila 0–3, columna 0–3). |

**Validación**: dentro de un mismo cartón, las 16 figuras MUST ser todas distintas (sin
repetición interna) para que el patrón de victoria (fila/columna/diagonal) sea siempre
alcanzable de forma no trivial.

**Nota de multiplicidad**: un mismo `Cartón` (ej. id=3) puede estar en uso simultáneamente por
varios jugadores de la misma partida (spec.md, Assumptions) — por eso el progreso de marcado
NO vive en el `Cartón` en sí, sino en `CartonEnJuego` (ver abajo), que es por-jugador.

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
| `creditos` | `number` | Inicia en `2` (FR-003). No baja de 0. Se recarga a `2` al finalizar cada partida (FR-015, versión de prueba). |
| `modo` | `"manual" \| "automatico"` | Inicia en `"manual"`. Cambiable en cualquier momento (FR-009). |
| `cartonesPrevisualizados` | `number[]` | IDs de cartón que el jugador está considerando mientras la partida está en `"espera"`. Gratis y libremente editable (FR-002); no descuenta créditos. Solo tiene sentido durante `"espera"`. |
| `cartones` | `CartonEnJuego[]` | Cartones **en juego** reales, con sus marcas. Vacío hasta que `POST /api/game/start` convierte `cartonesPrevisualizados` en `cartones` (FR-004, FR-017). |
| `conectado` | `boolean` | `false` mientras la conexión SSE está caída (edge case de desconexión). Lo actualiza la propia ruta `GET /api/game/stream` al abrir/cerrar la conexión (ver contracts/api.md). |

**Regla de previsualización → compromiso de créditos**: agregar un cartón a
`cartonesPrevisualizados` solo requiere `cartonesPrevisualizados.length < creditos`; no toca
`creditos` ni `cartones` todavía, y se puede deshacer libremente (`deseleccionar`). Recién cuando
se llama `POST /api/game/start`, por cada id en `cartonesPrevisualizados` de cada jugador de la
sala: `creditos -= 1`, se agrega un `CartonEnJuego` a `cartones`, y `cartonesPrevisualizados` se
vacía. No hay flujo para "devolver" un crédito una vez comprometido (fuera de alcance:
compra/otorgamiento de créditos). **Versión de prueba**: al volver a `espera` tras
`POST /api/game/restart`, `creditos` se reinicia a `2` (no persiste el remanente) y tanto
`cartones` como `cartonesPrevisualizados` se vacían — la instancia de `Jugador` se conserva
(mismo `id`), solo se resetean estos tres campos.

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
| `ganadores` | `{ jugadorId: string; cartonId: number }[]` | Vacío hasta `estado === "finalizada"`; puede tener más de un elemento (empate, Edge Cases). |

### Transiciones de Estado

```text
espera ──(cualquier jugador llama POST /api/game/start, FR-017; hay ≥1 cartón seleccionado)──>
  [cuenta regresiva 3-2-1, FR-018] ──(automático tras 3s)──> en_curso
en_curso ──(algún CartonEnJuego completa un patrón)──> finalizada (con ganadores)
en_curso ──(bolsa.figurasRestantes se agota sin ganador)──> finalizada (sin ganadores)
finalizada ──(cualquier jugador llama POST /api/game/restart, FR-016)──> espera
```

La "cuenta regresiva" **no** es un valor propio de `Partida.estado` — durante esos 3 segundos
`estado` sigue siendo `"espera"`; es una secuencia de eventos SSE (`cuenta_regresiva`) más una
bandera interna (`cuentaRegresivaActiva`) que evita que dos llamados a `/start` casi simultáneos
disparen dos cuentas regresivas superpuestas. Al llegar a 0, el servidor recién ahí ejecuta la
transición real a `en_curso` (creación de la bolsa, arranque del temporizador de sorteo).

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
