# Implementation Plan: Calculadora de Daños de Conquest

**Branch**: `001-conquest-damage-calculator` | **Date**: 2026-12-22 | **Spec**: [spec.md](file:///c:/Development/conquestCalculator2/conquestcalculator/specs/001-conquest-damage-calculator/spec.md)  
**Input**: Feature specification from `/specs/001-conquest-damage-calculator/spec.md`

## Summary

Construir una aplicación web local SPA (React + TypeScript + Vite + Vanilla CSS con sistema de tokens propio, sin TailwindCSS) para simular daños de *Conquest: The Last Argument of Kings* **versión 2.0 (Core Rules 2026 Post-Adepticon)**. La aplicación presenta tres paneles responsive (atacante izquierda, defensor derecha, resultados a todo lo ancho debajo), consume un catálogo estático `src/data/catalog.json` extraído de los 11 PDFs oficiales de facción de 2026 (todos los regimientos y monstruos, sin personajes/oficiales/mejoras), permite editar estadísticas y reglas especiales temporalmente sin persistencia, y ejecuta un motor Monte Carlo puro en TypeScript (10.000 iteraciones por defecto, configurable) que devuelve las 4 medias principales, desglose *Impact*/*Clash*, resumen de valores efectivos, *stands* eliminados y probabilidad de aniquilación.

## Technical Context

**Language/Version**: TypeScript 5.x (strict) sobre Node.js `20+` (entorno verificado: `v26.13.0`)  
**Primary Dependencies**: React 19, Vite 6/7 (SPA). Sin TailwindCSS ni librerías de estado global. Script offline opcional de extracción PDF (`scripts/extract-catalog.mjs`) con `pdfjs-dist` o utilidad equivalente (solo *devDependency* / herramienta offline, cero dependencias PDF en runtime de la app).  
**Storage**: Fichero estático local `src/data/catalog.json` de solo lectura en tiempo de ejecución. Sin base de datos, sin backend, sin `localStorage` ni persistencia de ediciones temporales.  
**Testing**: Vitest + React Testing Library + `@testing-library/jest-dom` (`jsdom`), incluyendo pruebas unitarias deterministas del motor (`mulberry32`), tests estadísticos frente a esperanza matemática exacta, validación de esquema de `catalog.json` y pruebas de integración de la interfaz.  
**Target Platform**: Navegadores modernos de escritorio, tablet y móvil (`360px`–`1920px+`), ejecución 100 % local.  
**Project Type**: Single-project Web SPA (`src/` + `tests/` + `scripts/`).  
**Performance Goals**: 10.000 iteraciones completadas en `< 100 ms` típicos (objetivo `SC-002`: `< 1 s`) sin bloquear la interacción; carga inicial instantánea del catálogo estático.  
**Constraints**:
- Prohibido TailwindCSS (constitución del proyecto: Vanilla CSS exclusivo con tokens en `src/index.css`).
- Cero persistencia de cambios temporales (`FR-012`, `SC-003`).
- Fidelidad estricta a *Conquest TLAoK Core Rules 2026 Post-Adepticon* (excepción de `1` en Defensa, `Inspired` tras modificadores de `Clash` / re-roll `6`s en `5+` / no aplica a `Impact`, `Volley` sin moral y `+1 Barrage` en rango efectivo, bonus de `Resolve` por `stands`, `Flank` re-roll éxitos moral, `Rear` fallo automático moral salvo `Iron Discipline`/`Indomitable`, apilamiento `Rule (X)` vs `Rule (+X)`).
- Compatibilidad Windows PowerShell (`npm.cmd` documentado en `quickstart.md`).  
**Scale/Scope**: 11 facciones oficiales, todos los regimientos y monstruos extraídos de los PDFs 2026 (~150–250 unidades estimadas), reglas universales del capítulo 11 + reglas de facción con efecto en combate, 1 vista principal de 3 paneles responsive.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio / Requisito Constitucional | Estado | Evidencia en el diseño |
|--------------------------------------|--------|------------------------|
| **I. Component-Driven Architecture** | ✅ PASS | Componentes pequeños y enfocados en `src/components/`; separación estricta entre UI y lógica pura de simulación en `src/engine/`. |
| **II. State Management** | ✅ PASS | Estado local predecible con `useReducer` en `src/App.tsx` (sin estado global externo); estado derivado (`isStale`, `isDirty`, límites de stands). |
| **III. Responsive & Premium Aesthetics** | ✅ PASS | Vanilla CSS exclusivamente con tokens centralizados en `src/index.css` (paleta pizarra/obsidiana + acentos metálicos dorado/carmesí/cobalto, `tabular-nums`, gradientes sutiles, micro-animaciones, CSS Grid 3 paneles responsive 360px–1920px+). Sin TailwindCSS. |
| **IV. Testing Requirements** | ✅ PASS | Vitest + RTL: tests unitarios de `src/engine/` (reglas v2.0, convergencia estadística, `catalog.json`) + tests de integración de flujos clave (selección, `Charge → Inspired`, edición no persistente, stale indicator, restauración). |
| **V. Code Quality & Consistency** | ✅ PASS | TypeScript `strict`, ESLint + Prettier configurados, contratos explícitos y tipos compartidos en `src/types/`. |
| **Minimum Tech Stack** | ✅ PASS | React.js + Vite + TypeScript + Vanilla CSS (`src/index.css`). Sin TailwindCSS. |

*Re-evaluación post-diseño (Phase 1)*: Todos los gates siguen en **PASS**. No existen violaciones ni complejidad injustificada.

## Project Structure

### Documentation (this feature)

```text
specs/001-conquest-damage-calculator/
├── plan.md              # Este documento
├── research.md          # Phase 0: decisiones técnicas y reglas exactas 2026
├── data-model.md        # Phase 1: entidades, invariantes y transiciones de estado
├── quickstart.md        # Phase 1: arranque local, tests y validación manual
├── contracts/
│   ├── catalog-schema.json   # JSON Schema de src/data/catalog.json
│   └── simulation-engine.md  # Contrato de la API pura de src/engine/
├── checklists/
│   └── requirements.md
└── tasks.md             # Generado por /speckit-tasks (NO creado en /speckit-plan)
```

### Source Code (repository root)

```text
index.html
package.json
tsconfig.json
vite.config.ts
eslint.config.js
.prettierrc
scripts/
└── extract-catalog.mjs          # Script offline para generar src/data/catalog.json desde los 11 PDFs 2026
src/
├── main.tsx
├── index.css                    # Sistema de diseño completo (tokens, reset, tipografía, grid, utilidades base)
├── App.tsx                      # Contenedor principal (useReducer, layout de 3 paneles + barra de combate)
├── types/
│   ├── catalog.ts               # Faction, UnitDefinition, UnitStats, SpecialRuleDefinition, UnitRuleRef
│   └── simulation.ts            # ActiveUnitState, CombatConfig, SimulationResult, PhaseBreakdown, EffectiveStatsSummary
├── data/
│   ├── catalog.json             # Catálogo estático (11 facciones, regimientos/monstruos, reglas universales y de facción)
│   └── loadCatalog.ts           # Carga segura, indexación (Map por id) y validación estructural de runtime
├── engine/
│   ├── rng.ts                   # Rng type + mulberry32 seeded PRNG + defaultRng
│   ├── rulesRegistry.ts         # Stacking Rule(X)/Rule(+X), hooks declarativos y reglas universales + de facción
│   ├── resolveStats.ts          # resolveEffectiveStats(): Clash/Volley, Defense/Evasion, Resolve, Morale behavior
│   ├── combatPhases.ts          # Resolución individual de Impact, Clash (con Support) y Volley (con Effective Range)
│   ├── simulate.ts              # runSimulation(), validateSimulationInput(), computeConfigSignature()
│   └── index.ts                 # Barrel export público del motor
├── state/
│   └── calculatorReducer.ts     # Reducer puro, invariantes (standCount, Charge→Inspired, reset, cambio de facción)
└── components/
    ├── Header/
    │   └── AppHeader.tsx        # Título, badge de versión de reglas (2026 Post-Adepticon), descripción breve
    ├── UnitPanel/
    │   ├── UnitPanel.tsx        # Panel completo (izquierda atacante / derecha defensor)
    │   ├── UnitSelector.tsx     # Filtro por facción → selector de unidad + tamaño en stands
    │   ├── StatsEditor.tsx      # Grid editable temporalmente de M/V/C/A/W/R/D/E + marca de modificado
    │   ├── SpecialRulesEditor.tsx # Lista de reglas activas, quitar, editar parámetro X/alcance y añadir desde catálogo
    │   └── UnitPanel.css
    ├── CombatControls/
    │   ├── CombatControlsBar.tsx # Tipo (Melee/Ranged), arco (Front/Flank/Rear), stands contacto/soporte o clear/effective, Charge (+ fase Impact/Clash), Inspired, Aimed, Cover, Broken, Iteraciones y botón Simular
    │   └── CombatControlsBar.css
    ├── ResultsPanel/
    │   ├── ResultsPanel.tsx     # Panel ancho completo inferior: estado vacío/stale, 4 KPIs medios, stands eliminados, % aniquilación, desglose Impact/Clash y resumen de valores efectivos
    │   └── ResultsPanel.css
    └── common/
        ├── NumberStepper.tsx    # Control numérico accesible (+/- y entrada directa con validación)
        └── StatusBanner.tsx     # Avisos de error de JSON, validación o resultados desactualizados
tests/
├── unit/
│   ├── engine/
│   │   ├── resolveStats.test.ts    # Stacking, Inspired (incl. 5+), Clash 6+, Resolve por stands, Flank/Rear, Shield/Linebreaker/Smite
│   │   ├── combatPhases.test.ts    # Impact (todos los stands, sin Inspired), Support, Volley (Effective Range, sin moral), Defense exception
│   │   ├── specialRules.test.ts    # Cobertura de reglas universales cap. 11 y reglas de facción con efecto en combate
│   │   └── simulate.test.ts        # Convergencia estadística frente a esperanza matemática exacta, 0 stands, determinismo, perf <1s
│   ├── data/
│   │   └── catalog.test.ts         # Valida src/data/catalog.json contra esquema, referencias cruzadas y 11 facciones
│   └── state/
│       └── calculatorReducer.test.ts # Cambio facción, recorte stands, Charge→Inspired auto-check, reset no persistente
└── integration/
    └── app.test.tsx                # Flujo completo de usuario: selección, simulación, edición temporal, stale indicator, restauración, error states
```

**Structure Decision**: Single-project SPA (`src/`, `tests/`, `scripts/`). Cumple estrictamente la arquitectura por componentes de la Constitución, mantiene `src/engine/` 100 % independiente de React para facilitar pruebas exhaustivas y conserva los estilos en Vanilla CSS colocados junto a cada componente apoyándose en los tokens globales de `src/index.css`.

## Complexity Tracking

No existen violaciones de la Constitución que requieran justificación.
