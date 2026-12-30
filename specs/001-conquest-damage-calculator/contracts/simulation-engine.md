# Contract: Simulation Engine API (`src/engine/`)

Este módulo es puro en TypeScript (sin imports de React ni del DOM) y expone la interfaz estable que consumen la UI y los tests.

## 1. Tipos de entrada y salida

```ts
export type Rng = () => number; // Devuelve un número en [0, 1)

export interface SimulationParticipant {
  stats: UnitStats;
  standCount: number;
  unitClass: UnitClass;
  rules: UnitRuleRef[];
  broken?: boolean;
}

export interface SimulationInput {
  attacker: SimulationParticipant;
  defender: SimulationParticipant;
  combat: CombatConfig;
  specialRulesById: ReadonlyMap<string, SpecialRuleDefinition>;
}
```

## 2. Funciones públicas

### `runSimulation(input: SimulationInput, rng?: Rng): SimulationResult`
- Ejecuta exactamente `input.combat.iterations` iteraciones independientes.
- Valida `iterations` (`1..500000`) y lanza un error descriptivo si es inválido.
- Devuelve medias exactas (sin redondear; el redondeo a 2 decimales corresponde únicamente a la capa de presentación) garantizando:
  - `avgTotalWounds === avgAttackWounds + avgMoraleWounds` (salvo tolerancia de coma flotante `< 1e-9`).
  - `0 <= avgStandsDestroyed <= defender.standCount`.
  - `0 <= wipeoutProbability <= 100`.
  - `impactBreakdown` y `clashBreakdown` presentes solo cuando `attackType === "melee" && charged && chargePhase === "impact_and_clash"`.
  - `effectiveStats` refleja los valores efectivos exactos aplicados antes de las tiradas.
- Si los *stands* participantes suman `0` (o dados `0`), devuelve `0` en todas las métricas de impacto y daño sin errores ni `NaN`.

### `resolveEffectiveStats(input: SimulationInput): EffectiveStatsSummary`
- Función pura reutilizada tanto por el motor de simulación como por la vista previa / resumen en UI.
- Implementa exactamente las reglas de *stacking* (`p. 96`), *Inspired* (`p. 50/99`), *Aimed Shot* (`p. 36/96`), *Clash 6+* (`p. 46`), *Cover* (`p. 39`), *Cleave / Brutal Impact / Armor Piercing / Hardened*, *Shield / Bastion / Phalanx / Linebreaker / Smite*, bonus de *Resolve* por *stands* (`p. 60`), *Terrifying* y *Flank/Rear* (`p. 46`).

### `validateSimulationInput(input: SimulationInput): string[]`
- Devuelve lista de mensajes de validación legibles en español (vacía si es válido).

### `computeConfigSignature(input: SimulationInput): string`
- Devuelve una cadena determinista que identifica la configuración actual (para detectar `isStale` en el panel de resultados).

### `createSeededRng(seed: number): Rng`
- Implementación `mulberry32` determinista para tests unitarios y pruebas de convergencia estadística.

## 3. Garantías del motor

- **Sin mutaciones**: Nunca modifica los objetos de entrada (`attacker`, `defender`, `combat`).
- **Sin persistencia**: No accede a `localStorage`, `sessionStorage`, `indexedDB` ni `fetch`.
- **Re-roll único**: Cada dado rastrea si ya fue re-lanzado; ningún dado se re-lanza más de una vez.
- **Separación de fases**: En `impact_and_clash`, las heridas de *Impact* se aplican a un contador temporal de *stands* del defensor antes de resolver el *Clash* y sus *Morale Tests*.
