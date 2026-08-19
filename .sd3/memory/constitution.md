<!--
Sync Impact Report
Version change: [TEMPLATE] → 1.0.0
Modified principles: N/A (initial ratification, no prior named principles)
Added sections:
  - Principle I: Simplicidad Primero (YAGNI)
  - Principle II: UX, Accesibilidad y Diseño Responsive
  - Principle III: Rendimiento Percibido
  - Stack Tecnológico y Restricciones
  - Flujo de Desarrollo
  - Governance
Removed sections: none (template placeholders replaced)
Templates requiring updates:
  - .sd3/templates/plan-template.md ✅ no changes needed (Constitution Check section is generated dynamically from this file)
  - .sd3/templates/spec-template.md ✅ no changes needed (generic, no hardcoded principle references)
  - .sd3/templates/tasks-template.md ✅ no changes needed (generic, no hardcoded principle references)
  - .sd3/templates/commands/*.md ⚠ N/A (directory does not exist in this installation)
Follow-up TODOs: none
-->

# Lotería Game Constitution

## Core Principles

### I. Simplicidad Primero (YAGNI)
El código MUST resolver el problema actual, no problemas hipotéticos futuros. Se prohíben
abstracciones, capas de configuración o patrones de diseño que no estén justificados por un
requisito presente en el código. Ante dos soluciones igualmente correctas, se elige la más
simple de leer y mantener, aunque implique algo de repetición. Las dependencias nuevas
(librerías, frameworks, servicios) MUST justificarse frente a resolverlo con lo que ya
provee Next.js/React antes de agregarse.

**Rationale**: Este es un proyecto personal/hobby; el mayor riesgo no es escalar mal, sino
perder velocidad de iteración por complejidad prematura.

### II. UX, Accesibilidad y Diseño Responsive
Toda interfaz nueva o modificada MUST funcionar correctamente en móvil, tablet y desktop
(diseño responsive, sin scroll horizontal ni elementos cortados). Los elementos interactivos
(cartas, botones, controles del juego) MUST ser operables por teclado y MUST exponer texto
alternativo/etiquetas accesibles (`alt`, `aria-label`) para lectores de pantalla. El contraste
de color MUST cumplir un mínimo razonable de legibilidad (equivalente a WCAG AA) para texto y
estados del juego (carta seleccionada, ganada, bloqueada).

**Rationale**: Es un juego visual e interactivo; una mala experiencia en móvil o para usuarios
que navegan por teclado invalida el propósito del producto, sin importar qué tan simple sea
el código.

### III. Rendimiento Percibido
Los componentes React MUST evitar renders innecesarios en las rutas críticas del juego
(mezcla de cartas, selección, verificación de coincidencias): usar memoización (`memo`,
`useMemo`, `useCallback`) solo cuando un re-render medible lo justifique, no por defecto.
Las imágenes de cartas MUST usar `next/image` (o un formato optimizado equivalente) y MUST
mantenerse livianas (compresión adecuada, dimensiones acordes al uso real). Las animaciones e
interacciones MUST sentirse fluidas (evitar bloqueos perceptibles del hilo principal ante
clics del usuario).

**Rationale**: En un juego de memoria, la percepción de fluidez en la interacción (voltear
cartas, animaciones) es parte central de la experiencia; medir antes de optimizar evita
gastar esfuerzo donde no se nota.

## Stack Tecnológico y Restricciones

- **Framework**: Next.js 14 con App Router (directorio `app/`). No se introduce Pages Router.
- **Lenguaje**: TypeScript es el estándar para código nuevo (`.tsx`/`.ts`). El código
  existente en `.jsx` se migra de forma progresiva cuando se toque por otra razón (bug fix,
  nueva funcionalidad); no se exige una migración masiva de una sola vez.
- **Estilos**: Tailwind CSS como mecanismo principal de estilado.
- **Calidad de código**: ESLint (config existente en `.eslintrc.json`) MUST pasar sin errores
  antes de considerar una tarea terminada. No es obligatorio un framework de testing
  automatizado dado el alcance hobby del proyecto, pero se recomienda para lógica de juego
  no trivial (barajado, verificación de victoria) cuando el autor lo considere valioso.
- **Assets**: Imágenes de cartas y otros recursos estáticos viven en `public/` y MUST
  optimizarse antes de incorporarse (peso razonable para web).

## Flujo de Desarrollo

- El desarrollo de nuevas funcionalidades sigue el ciclo SD3: `/sd3-analyst-specify` →
  (opcional `/sd3-analyst-clarify`) → `/sd3-architect-plan` → `/sd3-engineer-tasks` →
  (opcional `/sd3-qa-analyze`) → `/sd3-engineer-implement`.
- Cambios triviales (typos, ajustes de estilo menores) pueden saltarse el ciclo completo a
  criterio del desarrollador, siempre respetando los principios de esta constitución.
- Cada plan generado por `/sd3-architect-plan` MUST incluir una sección "Constitution Check"
  que valide explícitamente el cumplimiento de los tres principios anteriores antes de pasar
  a la fase de tareas.

## Governance

Esta constitución prevalece sobre cualquier otra guía o convención informal del proyecto
(incluyendo instrucciones previas en `CLAUDE.md`). Cualquier plan, spec o tarea que la
contradiga MUST justificar explícitamente la excepción o ser corregido.

**Procedimiento de enmienda**: Los cambios a esta constitución se proponen describiendo el
principio o sección afectada y la razón del cambio; se aplican editando directamente
`.sd3/memory/constitution.md` mediante `/sd3-architect-constitution`, generando un nuevo
Sync Impact Report y actualizando la versión según semver:
- **MAJOR**: eliminación o redefinición incompatible de un principio existente.
- **MINOR**: adición de un nuevo principio o sección, o ampliación material de una guía.
- **PATCH**: aclaraciones de redacción, correcciones no semánticas.

**Revisión de cumplimiento**: Antes de pasar de `/sd3-architect-plan` a
`/sd3-engineer-tasks`, el plan MUST demostrar cumplimiento de los principios I–III. Cualquier
desviación MUST documentarse explícitamente con su justificación en el propio plan.

**Version**: 1.0.0 | **Ratified**: 2026-08-19 | **Last Amended**: 2026-08-19
