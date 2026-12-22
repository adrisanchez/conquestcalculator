# Tasks: Calculadora de Daños de Conquest

**Input**: Design documents from `/specs/001-conquest-damage-calculator/`  
**Prerequisites**: [plan.md](file:///c:/Development/conquestCalculator2/conquestcalculator/specs/001-conquest-damage-calculator/plan.md), [spec.md](file:///c:/Development/conquestCalculator2/conquestcalculator/specs/001-conquest-damage-calculator/spec.md), [research.md](file:///c:/Development/conquestCalculator2/conquestcalculator/specs/001-conquest-damage-calculator/research.md), [data-model.md](file:///c:/Development/conquestCalculator2/conquestcalculator/specs/001-conquest-damage-calculator/data-model.md), [contracts/](file:///c:/Development/conquestCalculator2/conquestcalculator/specs/001-conquest-damage-calculator/contracts/)

**Tests**: Incluidos porque la Constitución del proyecto (Principio IV: *Testing Requirements*) exige cobertura de tests unitarios para lógica crítica/estado y tests de integración para flujos clave de usuario.

**Organization**: Las tareas están agrupadas por historia de usuario (`US1`–`US5`) para permitir entrega y validación incremental.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Puede ejecutarse en paralelo (archivos distintos, sin dependencias sobre tareas incompletas).
- **[Story]**: Historia de usuario a la que pertenece (`[US1]`–`[US5]`).
- Todas las rutas son relativas a la raíz del repositorio.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Inicializar el proyecto React 19 + TypeScript + Vite + Vanilla CSS + Vitest + ESLint/Prettier conforme a la Constitución.

- [ ] T001 Initialize `package.json`, `tsconfig.json`, and `vite.config.ts` with React 19, TypeScript (`strict`), Vite, Vitest, React Testing Library, `@testing-library/jest-dom`, `jsdom`, and `pdfjs-dist` (devDependency for offline catalog extraction) in repository root
- [ ] T002 [P] Configure ESLint and Prettier in `eslint.config.js` and `.prettierrc` (with `npm.cmd` scripts `dev`, `build`, `preview`, `test`, `lint`, `format` in `package.json`)
- [ ] T003 [P] Create HTML shell with Spanish metadata and semantic root in `index.html` and entry point in `src/main.tsx`
- [ ] T004 Create global Vanilla CSS design system (tokens, color palette, typography with `tabular-nums`, reset, responsive 3-panel grid skeleton, button/input/badge base tokens, NO TailwindCSS) in `src/index.css`
- [ ] T005 [P] Configure Vitest setup file (`@testing-library/jest-dom`) in `tests/setup.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Tipos de dominio, catálogo oficial `src/data/catalog.json` (11 facciones de 2026), cargador seguro, registro base de reglas, PRNG determinista, reducer inicial y componentes comunes.

**⚠️ CRITICAL**: Ninguna historia de usuario puede comenzar hasta completar esta fase.

- [ ] T006 [P] Define catalog types (`Faction`, `UnitClass`, `UnitStats`, `UnitRuleRef`, `UnitDefinition`, `SpecialRuleDefinition`, `RuleEffect`, `CatalogData`) in `src/types/catalog.ts`
- [ ] T007 [P] Define simulation/state types (`ActiveUnitState`, `AttackType`, `AttackArc`, `ChargePhaseMode`, `CombatConfig`, `PhaseBreakdown`, `EffectiveStatsSummary`, `SimulationParticipant`, `SimulationInput`, `SimulationResult`) in `src/types/simulation.ts`
- [ ] T008 Build offline extraction script `scripts/extract-catalog.mjs` to download the 11 official 2026 faction PDFs into a temp directory, extract all regiments and monsters (excluding `[Character]`s, officers, and upgrades), normalize stats and universal + faction special rules, and write `src/data/catalog.json` conforming to `specs/001-conquest-damage-calculator/contracts/catalog-schema.json`
- [ ] T009 Run `node scripts/extract-catalog.mjs` and audit generated `src/data/catalog.json` (verify all 11 factions, regiments/monsters only, no missing stats, universal chapter 11 rules + faction combat rules flagged accurately with `affectsCombat`, and emit coverage report `specs/001-conquest-damage-calculator/catalog-coverage.md` classifying each faction rule as `automated`, `partial-manual`, or `non-combat`)
- [ ] T010 [P] Implement safe catalog loader, `Map` indexing by id, and runtime structural validation (handling missing/malformed/empty JSON cleanly) in `src/data/loadCatalog.ts`
- [ ] T011 [P] Implement `Rng` interface, `defaultRng`, and deterministic `mulberry32` `createSeededRng` in `src/engine/rng.ts`
- [ ] T012 [P] Implement special rule stacking (`Rule (X)` max vs `Rule (+X)` additive per Core Rules 2026 p. 96) and initial rule registry structure in `src/engine/rulesRegistry.ts`
- [ ] T013 [P] Create reusable accessible UI primitives `src/components/common/NumberStepper.tsx`, `src/components/common/StatusBanner.tsx`, and `src/components/Header/AppHeader.tsx` (with accompanying Vanilla CSS files)
- [ ] T014 Write unit test validating `src/data/catalog.json` against `specs/001-conquest-damage-calculator/contracts/catalog-schema.json`, cross-references (`factionId`, `ruleId`), presence of all 11 factions, and malformed/empty JSON handling in `loadCatalog.ts` in `tests/unit/data/catalog.test.ts`

**Checkpoint**: Fundación y catálogo oficial `src/data/catalog.json` listos y validados.

---

## Phase 3: User Story 1 - Selección de unidades y simulación base de daño (Priority: P1) 🎯 MVP

**Goal**: Permitir filtrar por ejército y seleccionar unidad atacante (izquierda) y defensora (derecha), pulsar **Simular** y obtener las 4 medias principales (10.000 iteraciones por defecto) sobre el motor *Conquest TLAoK 2026*.

**Independent Test**: Abrir la app en local, elegir ejército + unidad en atacante y defensor, pulsar **Simular** y verificar valores coherentes en ataques con éxito medios, heridas por ataques medias, heridas por moral medias y heridas totales medias (`total = attack + morale`).

### Tests for User Story 1

- [ ] T015 [P] [US1] Write unit tests for base effective stat resolution (`Clash`, `Defense`, `Evasion`, `Resolve` stand-count bonus, Defense `0/0` exception) in `tests/unit/engine/resolveStats.test.ts`
- [ ] T016 [P] [US1] Write unit tests for `runSimulation` mathematical expectation convergence (`SC-004`), `avgTotalWounds === avgAttackWounds + avgMoraleWounds` (`SC-005`), `0` stands edge case, and determinism with seeded RNG in `tests/unit/engine/simulate.test.ts`
- [ ] T017 [P] [US1] Write unit tests for faction change clearing unit and default unit loading in `tests/unit/state/calculatorReducer.test.ts`

### Implementation for User Story 1

- [ ] T018 [P] [US1] Implement `resolveEffectiveStats` (base melee stats, Defense vs Evasion selection, Resolve bonus for 4–6 / 7–9 / 10+ stands per p. 60) in `src/engine/resolveStats.ts`
- [ ] T019 [P] [US1] Implement base combat sequence (`rollAttackHits`, `rollDefenseSaves` with p. 40 exception that `1` does NOT auto-pass when `Defense=0` and `Evasion=0`, `rollMoraleTests`) in `src/engine/combatPhases.ts`
- [ ] T020 [US1] Implement `runSimulation`, `validateSimulationInput`, `computeConfigSignature`, and barrel exports in `src/engine/simulate.ts` and `src/engine/index.ts` (depends on T018, T019)
- [ ] T021 [P] [US1] Implement core calculator reducer (`SELECT_FACTION`, `SELECT_UNIT`, `SET_STAND_COUNT`, `SET_RESULT`, empty initial state) in `src/state/calculatorReducer.ts`
- [ ] T022 [P] [US1] Create `src/components/UnitPanel/UnitSelector.tsx`, `src/components/UnitPanel/UnitPanel.tsx`, and `src/components/UnitPanel/UnitPanel.css` (faction filter → unit select → read-only summary + stand size selector, empty-faction message)
- [ ] T023 [P] [US1] Create `src/components/ResultsPanel/ResultsPanel.tsx` and `src/components/ResultsPanel/ResultsPanel.css` displaying the 4 core average KPIs (`ataques con éxito medios`, `heridas por ataques medias`, `heridas por moral medias`, `heridas totales medias`) and empty/error states
- [ ] T024 [US1] Assemble initial 3-panel MVP with explicit **Simular** button and JSON load error handling in `src/App.tsx` (depends on T020, T021, T022, T023)

**Checkpoint**: User Story 1 (MVP) completamente funcional y verificable de forma independiente.

---

## Phase 4: User Story 2 - Configuración de condiciones y modificadores de combate (Priority: P1)

**Goal**: Modelar fielmente todos los modificadores tácticos de *Conquest TLAoK 2026* (melee/ranged, stands en contacto/soporte o clear/effective range, `Charge` con auto-marcado de `Inspired` y selector `Impact + Clash` / `Impact` / `Clash`, `Aimed`, `Cover`, `Front`/`Flank`/`Rear`, `Broken`) y todas las reglas especiales universales (cap. 11) y de facción con efecto en combate.

**Independent Test**: Variar cada modificador aisladamente sobre dos unidades fijas y comprobar que los controles incompatibles se deshabilitan (`FR-009`), `Charge` activa `Inspired` por defecto (desmarcable), `Volley` no causa moral y aplica `+1 Barrage` en rango efectivo, y `Flank`/`Rear` afectan a `Shield`/`Phalanx`/`Support`/`Resolve`.

### Tests for User Story 2

- [ ] T025 [P] [US2] Write unit tests for `Impact Attacks` (all stands contribute, unaffected by `Inspired`/Clash-only rules, post-Impact defender stand count carried into `Clash` & `Resolve`), `Support Attacks` (lost on Flank/Rear unless `Iron Discipline`), `Volley` (`+1 Barrage` in Effective Range, Cover `-1`, zero Morale Tests per p. 41), and `Flank`/`Rear` morale behavior in `tests/unit/engine/combatPhases.test.ts`
- [ ] T026 [P] [US2] Write comprehensive unit tests covering universal Chapter 11 combat rules (`Aimed Shot`, `Arcing Fire`, `Armor Piercing`, `Bastion`, `Brittle`, `Brutal Impact`, `Cleave`, `Counter-Attack`, `Dauntless`, `Deadly Blades`/`Shot`, `Deadshots`, `Dread`, `Fearless`/`Bravery`, `Fiend Hunter`, `Flawless Strikes`/`Precise Shot`, `Flurry`, `Fury`, `Glorious Charge`, `Hardened`, `Impact`, `Indomitable`, `Iron Discipline`, `Linebreaker`, `Loose Formation`, `Longshot`, `Oblivious`, `Opportunists`, `Parry`, `Phalanx`, `Rapid Volley`/`Relentless Blows`, `Shield`, `Shock`, `Smite`, `Support`, `Sureshot`, `Tenacious`, `Terrifying`, `Torrential Fire`, `Untouchable`) plus faction-specific combat rules from `catalog.json` in `tests/unit/engine/specialRules.test.ts`
- [ ] T027 [US2] Extend `tests/unit/state/calculatorReducer.test.ts` to verify `Charge → Inspired` auto-check (and manual uncheck), stand clamping when attacker `standCount` shrinks, and `effectiveRangeStands <= clearShotStands <= standCount`

### Implementation for User Story 2

- [ ] T028 [US2] Implement full universal Chapter 11 and faction-specific combat rule handlers in `src/engine/rulesRegistry.ts` (including single re-roll enforcement, `Dread` vs `Dauntless`, `Clash 6+` → `Relentless Blows`, and `Inspired` overflow to re-roll `6`s at `5+`)
- [ ] T029 [US2] Update `src/engine/resolveStats.ts` to incorporate `Inspired` (applied last, Clash only), `Aimed Shot`, `Cover`/`Sureshot`, `Flank`/`Rear`, `Shield`/`Bastion`/`Phalanx`/`Linebreaker`/`Smite`, `Cleave`/`Brutal Impact`/`Armor Piercing`/`Hardened`, `Terrifying`/`Fearless`, and `Broken` defender status
- [ ] T030 [US2] Update `src/engine/combatPhases.ts` to resolve `Impact`, `Clash` (with `Support`), `Impact + Clash` sequential stand tracking, and `Volley` (`clearShotStands`, `effectiveRangeStands`, `Loose Formation`, `Torrential Fire`, `attackArc` affecting only `Shield`/`Phalanx`/`Opportunists`, no Morale Tests)
- [ ] T031 [US2] Update `src/state/calculatorReducer.ts` with actions for `attackType`, `attackArc`, `engagedStands`, `supportStands`, `clearShotStands`, `effectiveRangeStands`, `cover`, `charged` (auto-setting `inspired = true` on `false → true`), `chargePhase`, `inspired`, `aimed`, and defender `broken`
- [ ] T032 [US2] Create `src/components/CombatControls/CombatControlsBar.tsx` and `src/components/CombatControls/CombatControlsBar.css` disabling non-applicable controls per `attackType`, keeping `attackArc` active in `Volley` with brief helper text («En distancia solo afecta a *Shield*, *Phalanx* y *Opportunists*»), displaying charge phase selector when `charged` is active, and integrating into `src/App.tsx`

**Checkpoint**: User Stories 1 y 2 completas; motor 100 % fiel a *Core Rules 2026 Post-Adepticon* y 11 facciones.

---

## Phase 5: User Story 3 - Edición temporal de estadísticas y reglas especiales (Priority: P2)

**Goal**: Permitir modificar temporalmente todas las estadísticas de combate (`M`, `V`, `C`, `A`, `W`, `R`, `D`, `E`) y añadir/quitar/parametrizar reglas especiales en atacante y defensor sin ninguna persistencia ni alteración del JSON base.

**Independent Test**: Editar `Attacks`/`Defense`, añadir `Cleave (2)`, simular para ver el impacto, confirmar que no se escribe en `localStorage`/JSON y que al cambiar de unidad o recargar vuelven los valores base.

### Tests for User Story 3

- [ ] T033 [P] [US3] Extend `tests/unit/state/calculatorReducer.test.ts` for stat overrides, adding/removing/updating parameterized special rules (`value`, `range`), duplicate rule prevention, and `isDirty` tracking
- [ ] T034 [US3] Add integration test covering temporary stat editing, adding/removing rules, simulation impact, and zero persistence across unit reselection in `tests/integration/app.test.tsx`

### Implementation for User Story 3

- [ ] T035 [P] [US3] Create `src/components/UnitPanel/StatsEditor.tsx` allowing bounded temporary editing of `M`, `V`, `C`, `A`, `W`, `R`, `D`, `E` with visual badge highlighting modified values compared to `baseUnit.stats` and helper note pointing to `SpecialRulesEditor` for `Impact (X)`
- [ ] T036 [P] [US3] Create `src/components/UnitPanel/SpecialRulesEditor.tsx` displaying active rule chips (distinguishing combat vs non-combat informative rules), parameter editors (`X` and `range`), remove button, and searchable dropdown to add rules from `catalog.specialRules` (preventing duplicates)
- [ ] T037 [US3] Wire `StatsEditor` and `SpecialRulesEditor` with reducer actions (`UPDATE_STAT`, `ADD_RULE`, `REMOVE_RULE`, `UPDATE_RULE_PARAM`) inside `src/components/UnitPanel/UnitPanel.tsx`

**Checkpoint**: Edición temporal no persistente de estadísticas y reglas especiales lista y probada.

---

## Phase 6: User Story 4 - Configuración de iteraciones y claridad del resultado (Priority: P2)

**Goal**: Hacer configurable y validado el número de iteraciones (default `10000`, rango `1..500000`), avisar cuando los resultados quedan desactualizados (`isStale`) y mostrar desglose *Impact* vs *Clash*, resumen de valores efectivos, *stands* eliminados medios y % de aniquilación.

**Independent Test**: Probar iteraciones inválidas (`0`, `-5`, vacío, `999999`), ejecutar con `1000` y `50000`, cambiar un parámetro para ver el badge de resultado desactualizado y confirmar el desglose *Impact*/*Clash*, valores efectivos y % de aniquilación.

### Tests for User Story 4

- [ ] T038 [P] [US4] Add unit tests in `tests/unit/engine/simulate.test.ts` verifying `iterations` validation (`1..500000`), `impactBreakdown` / `clashBreakdown` presence only in `impact_and_clash`, `avgStandsDestroyed`, `wipeoutProbability`, and `computeConfigSignature` change detection
- [ ] T039 [US4] Add integration tests for invalid iterations blocking simulation, stale results banner appearing on any edit and clearing on re-simulate, effective stats / wipeout display, and UI error states for catalog load failure and empty-faction selector (`FR-022`) in `tests/integration/app.test.tsx`

### Implementation for User Story 4

- [ ] T040 [US4] Implement iterations input validation (`1..500000`, default `10000`) and clear inline error feedback in `src/components/CombatControls/CombatControlsBar.tsx` and `src/App.tsx`
- [ ] T041 [US4] Enhance `src/components/ResultsPanel/ResultsPanel.tsx` and `src/components/ResultsPanel/ResultsPanel.css` with stale-results visual state (`isStale` via `configSignature`), `Impact` vs `Clash` breakdown table/cards when combined charge mode is active, compact `EffectiveStatsSummary` strip, average stands destroyed, and `%` wipeout probability (2-decimal formatting with `tabular-nums`)
- [ ] T042 [US4] Ensure `src/engine/simulate.ts` executes `10000` iterations in well under `1000 ms` (`SC-002`) and avoids allocating per-iteration objects inside hot loops

**Checkpoint**: Panel de resultados completo, validado e informativo con indicador de vigencia.

---

## Phase 7: User Story 5 - Distribución de tres paneles responsive y restauración rápida (Priority: P3)

**Goal**: Pulir el layout de 3 paneles responsive (`360px`–`1920px+`) con estética moderna de fantasía oscura y añadir la acción rápida de restaurar valores originales por unidad sin afectar al otro panel.

**Independent Test**: Comprobar botón **Restaurar original** en atacante/defensor (solo resetea ese panel) y verificar en viewport móvil (`360px`), tablet (`768px`) y escritorio (`1024px`, `1920px`) que no hay scroll horizontal ni solapamiento.

### Tests for User Story 5

- [ ] T043 [P] [US5] Add unit and integration tests for per-panel `RESET_UNIT` action verifying only the targeted panel reverts to `baseUnit` stats and rules in `tests/unit/state/calculatorReducer.test.ts` and `tests/integration/app.test.tsx`

### Implementation for User Story 5

- [ ] T044 [US5] Add `RESET_UNIT` reducer action and "Restaurar original" button (enabled only when `isDirty`) in `src/state/calculatorReducer.ts` and `src/components/UnitPanel/UnitPanel.tsx`
- [ ] T045 [US5] Refine responsive CSS Grid layout (`attacker defender` / `results` on `>= 1024px`, stacked cleanly below `1024px` down to `360px` with zero horizontal overflow) and curated dark tabletop aesthetic (gradients, focus rings, hover micro-animations, `prefers-reduced-motion`) across `src/index.css`, `src/components/UnitPanel/UnitPanel.css`, `src/components/CombatControls/CombatControlsBar.css`, and `src/components/ResultsPanel/ResultsPanel.css`
- [ ] T046 [US5] Add accessibility polish (`aria-label`, `aria-live="polite"` on simulation results, associated `<label htmlFor>`, keyboard navigation order, high contrast checks) across all interactive components

**Checkpoint**: Todas las historias de usuario (`US1`–`US5`) completas, responsive y accesibles.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Verificación integral de build, lint, tests, rendimiento, cobertura del catálogo JSON y documentación de arranque local.

- [ ] T047 [P] Create concise `README.md` with local run instructions (including `npm.cmd` note for Windows PowerShell), rules source attribution (2026 Post-Adepticon + 11 faction PDFs), and link to `specs/001-conquest-damage-calculator/quickstart.md`
- [ ] T048 Run full verification suite (`npm.cmd run lint`, `npm.cmd run test`, `npm.cmd run build`) and fix any reported warnings, type errors, or lint issues
- [ ] T049 Measure and record 10,000-iteration and 100,000-iteration execution time benchmark in `tests/unit/engine/simulate.test.ts` confirming `SC-002` (`< 1000 ms` for 10,000 iterations)
- [ ] T050 Audit `src/data/catalog.json` coverage summary against `specs/001-conquest-damage-calculator/catalog-coverage.md` (total factions = 11, unit counts per faction, clear descriptions for `non-combat`/`partial-manual` faction rules) and confirm `quickstart.md` manual validation flows

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: Sin dependencias — puede comenzar de inmediato.
- **Phase 2 (Foundational)**: Depende de Phase 1 — **BLOQUEA** todas las historias de usuario (`US1`–`US5`).
- **Phase 3 (US1 - P1 MVP)**: Depende de Phase 2.
- **Phase 4 (US2 - P1)**: Depende de Phase 3 (extiende el motor y controles base sobre US1).
- **Phase 5 (US3 - P2)**: Depende de Phase 3 (puede desarrollarse en paralelo con US2 en distintos archivos, salvo la integración final en `UnitPanel.tsx` / `calculatorReducer.ts`).
- **Phase 6 (US4 - P2)**: Depende de Phase 4 (necesita `impactBreakdown`/`clashBreakdown` y `EffectiveStatsSummary` completos).
- **Phase 7 (US5 - P3)**: Depende de Phase 5 y Phase 6 (restaure sobre `StatsEditor`/`SpecialRulesEditor` y layout final de todos los controles).
- **Phase 8 (Polish)**: Depende de todas las fases anteriores.

### Parallel Opportunities

- **Phase 1**: `T002`, `T003`, `T005` en paralelo tras `T001`.
- **Phase 2**: `T006`, `T007`, `T010`, `T011`, `T012`, `T013` en paralelo mientras `T008`–`T009` generan `src/data/catalog.json`.
- **Phase 3 (US1)**: `T015`, `T016`, `T017` en paralelo; luego `T018`, `T019`, `T021`, `T022`, `T023` en paralelo antes de `T020` y `T024`.
- **Phase 4 (US2)**: `T025`, `T026` en paralelo.
- **Phase 5 (US3)**: `T033`, `T035`, `T036` en paralelo.
- **Phase 8**: `T047` en paralelo con `T048`–`T050`.

### Parallel Example: User Story 1

```text
# Tests en paralelo:
T015 tests/unit/engine/resolveStats.test.ts
T016 tests/unit/engine/simulate.test.ts
T017 tests/unit/state/calculatorReducer.test.ts

# Implementación independiente en paralelo:
T018 src/engine/resolveStats.ts
T019 src/engine/combatPhases.ts
T021 src/state/calculatorReducer.ts
T022 src/components/UnitPanel/UnitSelector.tsx + UnitPanel.tsx
T023 src/components/ResultsPanel/ResultsPanel.tsx
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Completar **Phase 1 (Setup)** y **Phase 2 (Foundational)** (incluyendo generación real de `src/data/catalog.json` desde los 11 PDFs de 2026).
2. Completar **Phase 3 (US1)** → **Parar y validar**: ya se puede filtrar por cualquiera de las 11 facciones, elegir dos unidades y simular 10.000 iteraciones con las 4 medias.

### Incremental Delivery

1. **Setup + Foundational** → Base técnica y catálogo JSON oficial validado.
2. **US1 (P1)** → MVP jugable de extremo a extremo.
3. **US2 (P1)** → Motor completo *Conquest TLAoK 2026* + modificadores tácticos + reglas especiales universales y de facción.
4. **US3 (P2)** → Edición temporal no persistente de estadísticas y reglas.
5. **US4 (P2)** → Iteraciones configurables/validadas, `isStale`, desglose `Impact/Clash`, valores efectivos y `%` aniquilación.
6. **US5 (P3)** → Restauración rápida por panel, pulido responsive `360px`–`1920px+` y accesibilidad.
7. **Polish** → `lint`, `test`, `build`, benchmark `< 1 s` y `README.md`.

---

## Notes

- Todos los archivos de estilo deben usar **Vanilla CSS** apoyados en `src/index.css` (prohibido TailwindCSS por la Constitución).
- En Windows PowerShell, usar `npm.cmd` (por política de ejecución restringida para `npm.ps1`).
- No commitear PDFs descargados dentro del repositorio: `scripts/extract-catalog.mjs` debe descargarlos en un directorio temporal (p. ej., `os.tmpdir()`) y escribir únicamente `src/data/catalog.json`.
- Cada tarea en `tasks.md` sigue el formato `- [ ] T### [P?] [US#?] Descripción con ruta`.
