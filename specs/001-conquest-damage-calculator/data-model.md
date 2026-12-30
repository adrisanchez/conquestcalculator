# Data Model: Calculadora de Daños de Conquest

**Feature**: `001-conquest-damage-calculator`  
**Date**: 2026-12-22

Todas las entidades se derivan de [spec.md](file:///c:/Development/conquestCalculator2/conquestcalculator/specs/001-conquest-damage-calculator/spec.md) y de las reglas oficiales *Conquest TLAoK Core Rules 2026 Post-Adepticon* + los 11 PDFs oficiales de facción de 2026.

## 1. Catálogo estático (`src/data/catalog.json`)

### `CatalogData`
Raíz del fichero JSON local de solo lectura en tiempo de ejecución.

| Campo | Tipo | Obligatorio | Descripción |
|-------|------|-------------|-------------|
| `schemaVersion` | `string` | Sí | Versión semántica del esquema (p. ej., `"1.0.0"`). |
| `rulesVersion` | `string` | Sí | Versión del reglamento fuente (p. ej., `"Conquest TLAoK 2026 Post-Adepticon"`). |
| `generatedAt` | `string` | Sí | Fecha ISO de generación del catálogo. |
| `factions` | `Faction[]` | Sí | Lista de las 11 facciones oficiales. |
| `specialRules` | `SpecialRuleDefinition[]` | Sí | Catálogo unificado de reglas universales (cap. 11) y reglas de facción con efecto en combate (y etiquetas informativas). |
| `units` | `UnitDefinition[]` | Sí | Todos los regimientos y monstruos de las 11 facciones (sin personajes, oficiales ni mejoras). |

### `Faction`

| Campo | Tipo | Obligatorio | Descripción |
|-------|------|-------------|-------------|
| `id` | `string` | Sí | Identificador único en kebab-case (p. ej., `"hundred-kingdoms"`, `"wadrhun"`). |
| `name` | `string` | Sí | Nombre oficial de la facción. |
| `accentColor` | `string` | No | Color hexadecimal sutil de identidad visual en la interfaz. |
| `sourcePdf` | `string` | Sí | URL/nombre del PDF oficial 2026 de origen. |

### `UnitClass`
`"infantry" | "cavalry" | "brute" | "monster" | "chariot"`

### `UnitStats`

| Campo | Tipo | Rango / Validación | Descripción |
|-------|------|--------------------|-------------|
| `march` | `number` | Entero `>= 0` | Movimiento (*March*, `M`). |
| `volley` | `number` | Entero `0..6` (`0` = `-`) | Habilidad a distancia (*Volley*, `V`). |
| `clash` | `number` | Entero `0..6` (`0` = `-`) | Habilidad cuerpo a cuerpo (*Clash*, `C`). |
| `attacks` | `number` | Entero `>= 0` | Ataques por *stand* (*Attacks*, `A`). |
| `wounds` | `number` | Entero `>= 1` | Heridas por *stand* (*Wounds*, `W`). |
| `resolve` | `number` | Entero `0..6` (`0` = `-`) | Moral (*Resolve*, `R`). |
| `defense` | `number` | Entero `0..6` (`0` = `-`) | Defensa (*Defense*, `D`). |
| `evasion` | `number` | Entero `0..6` (`0` = `-`) | Evasión (*Evasion*, `E`). |

### `UnitRuleRef`
Referencia a una regla especial asignada a una unidad (base o añadida temporalmente).

| Campo | Tipo | Obligatorio | Descripción |
|-------|------|-------------|-------------|
| `ruleId` | `string` | Sí | Debe existir en `CatalogData.specialRules[].id`. |
| `value` | `number` | Condicional | Parámetro numérico `X` si la regla es parametrizable (p. ej., `Cleave (2)` → `value: 2`, `Barrage (3)` → `value: 3`). |
| `range` | `number` | Condicional | Alcance en pulgadas para reglas de disparo como `Barrage (X)` (`20"` → `range: 20`). |

### `UnitDefinition`

| Campo | Tipo | Obligatorio | Descripción |
|-------|------|-------------|-------------|
| `id` | `string` | Sí | Identificador único (p. ej., `"hk-men-at-arms"`). |
| `factionId` | `string` | Sí | Clave foránea a `Faction.id`. |
| `name` | `string` | Sí | Nombre oficial del regimiento o monstruo. |
| `unitClass` | `UnitClass` | Sí | Tipo de *stand* (*Infantry*, *Cavalry*, *Brute*, *Monster*, *Chariot*). |
| `category` | `"regiment" | "monster"` | Sí | Distinción entre regimiento y monstruo (sin personajes). |
| `modelsPerStand` | `number` | Sí | Miniaturas por *stand* (informativo; `1` o `4` según tipo). |
| `size` | `{ min: number; default: number; max?: number }` | Sí | Tamaño inicial/mínimo/máximo en *stands* (`min >= 1`). |
| `stats` | `UnitStats` | Sí | Perfil base de estadísticas oficiales. |
| `specialRules` | `UnitRuleRef[]` | Sí | Reglas especiales base del perfil (incluyendo `Barrage`, `Impact`, `Support`, `Shield`, etc.). |
| `points` | `{ base?: number; perStand?: number }` | No | Coste en puntos informativo si aparece en el PDF. |

### `SpecialRuleDefinition`

| Campo | Tipo | Obligatorio | Descripción |
|-------|------|-------------|-------------|
| `id` | `string` | Sí | Identificador único en kebab-case (p. ej., `"cleave"`, `"brutal-impact"`, `"barrage"`). |
| `name` | `string` | Sí | Nombre oficial en inglés de *Conquest*. |
| `labelEs` | `string` | No | Traducción o etiqueta breve en español. |
| `scope` | `"universal" | "faction"` | Sí | Universal (cap. 11) o exclusiva de facción. |
| `factionId` | `string` | Condicional | Presente si `scope === "faction"`. |
| `category` | `"offense" | "defense" | "morale" | "ranged" | "melee" | "impact" | "general"` | Sí | Categoría principal para filtrado y badges. |
| `parameterized` | `boolean` | Sí | Si acepta un parámetro numérico `X`. |
| `hasRange` | `boolean` | No | `true` para `Barrage (X) (Y")` o variantes con alcance. |
| `affectsCombat` | `boolean` | Sí | `true` si altera la simulación matemática; `false` si solo es informativa. |
| `description` | `string` | Sí | Resumen conciso del efecto en español (fiel al texto oficial). |
| `effects` | `RuleEffect[]` | Condicional | Especificación declarativa de efectos reutilizables por el motor de reglas (opcional cuando requiere lógica dedicada vía `handlerKey`). |

## 2. Estado de sesión en cliente (NO persistente)

### `ActiveUnitState`
Representa el panel de atacante o defensor en memoria durante la sesión.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `factionId` | `string | null` | Ejército seleccionado en ese panel. |
| `unitId` | `string | null` | Unidad base seleccionada (filtrada por `factionId`). |
| `baseUnit` | `UnitDefinition | null` | Copia inmutable de la unidad original del JSON. |
| `standCount` | `number` | Tamaño actual configurado en *stands* (`>= 1`). |
| `statsOverride` | `UnitStats | null` | Estadísticas efectivas editables (inicializadas desde `baseUnit.stats`). |
| `rulesOverride` | `UnitRuleRef[]` | Reglas activas editables (inicializadas desde `baseUnit.specialRules`). |
| `isDirty` | `boolean` | Derivado: `true` si `statsOverride` o `rulesOverride` difieren de `baseUnit`. |
| `broken` | `boolean` | Opcional (defensor): si el regimiento está *Broken* (ignora bonos positivos a *Resolve*, p. 60). |

### `AttackType`
`"melee" | "ranged"`

### `AttackArc`
`"front" | "flank" | "rear"`

### `ChargePhaseMode`
`"impact_and_clash" | "impact_only" | "clash_only"`

### `CombatConfig`

| Campo | Tipo | Default | Reglas / Invariantes |
|-------|------|---------|----------------------|
| `attackType` | `AttackType` | `"melee"` | Cambia qué controles aplican (`FR-009`). |
| `attackArc` | `AttackArc` | `"front"` | Frente, flanco o retaguardia. |
| `engagedStands` | `number` | `min(3, attacker.standCount)` | Melee: *stands* en contacto (`0..attacker.standCount`). |
| `supportStands` | `number` | `max(0, attacker.standCount - engagedStands)` | Melee: *stands* no trabados que aportan *Support* (`0..attacker.standCount - engagedStands`). |
| `clearShotStands` | `number` | `attacker.standCount` | Ranged: *stands* en rango sin obstrucción (`0..attacker.standCount`). |
| `effectiveRangeStands` | `number` | `0` | Ranged: *stands* dentro de `< ½` del alcance (`0..clearShotStands`). |
| `cover` | `boolean` | `false` | Ranged: el defensor tiene cobertura (`-1` Volley salvo *Sureshot*). |
| `charged` | `boolean` | `false` | Melee: al pasar de `false → true`, marca `inspired = true` por defecto (desmarcable manualmente). |
| `chargePhase` | `ChargePhaseMode` | `"impact_and_clash"` | Solo relevante cuando `attackType === "melee" && charged`. |
| `inspired` | `boolean` | `false` | Melee: `+1` Clash tras otros modificadores (o re-roll `6`s si ya es `5+`). |
| `aimed` | `boolean` | `false` | Ranged: `+1` Volley (o re-roll `6`s si ya es `5+`). |
| `iterations` | `number` | `10000` | Entero `1..500000`. |

### `PhaseBreakdown`

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `avgHits` | `number` | Impactos con éxito medios de la fase. |
| `avgAttackWounds` | `number` | Heridas por ataque medias de la fase. |
| `avgMoraleWounds` | `number` | Heridas por moral medias de la fase. |
| `avgTotalWounds` | `number` | Suma de heridas medias de la fase. |
| `avgDiceRolled` | `number` | Dados de ataque lanzados en media. |

### `EffectiveStatsSummary`

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `attackSkillLabel` | `"Clash" | "Volley"` | Habilidad ofensiva evaluada. |
| `effectiveAttackSkill` | `number` | Valor efectivo de *Clash* o *Volley* tras modificadores. |
| `rerollsSixesOnHit` | `boolean` | `true` si *Inspired* o *Aimed* desbordó `5+`. |
| `effectiveDefense` | `number` | *Defense* efectiva tras *Cleave/AP/Brutal Impact/Hardened/Shield/etc.* |
| `effectiveEvasion` | `number` | *Evasion* efectiva del defensor. |
| `saveUsed` | `"Defense" | "Evasion" | "None"` | Salvación principal utilizada. |
| `effectiveResolve` | `number` | *Resolve* efectivo inicial del defensor (incluyendo bonus por tamaño y *Terrifying*). |
| `moraleBehavior` | `"normal" | "reroll_success" | "auto_fail" | "none"` | Efecto en moral (Volley = `"none"`, Flank = `"reroll_success"`, Rear = `"auto_fail"`). |

### `SimulationResult`

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `iterations` | `number` | Iteraciones efectivamente simuladas. |
| `avgHits` | `number` | Ataques con éxito medios totales. |
| `avgAttackWounds` | `number` | Heridas por ataques medias totales. |
| `avgMoraleWounds` | `number` | Heridas por moral medias totales. |
| `avgTotalWounds` | `number` | Heridas totales medias (`avgAttackWounds + avgMoraleWounds`). |
| `avgStandsDestroyed` | `number` | Media de *stands* defensores eliminados (`floor(totalWounds / defender.wounds)` acotado a `defender.standCount`). |
| `wipeoutProbability` | `number` | Porcentaje `0..100` de iteraciones donde `totalWounds >= defender.standCount * defender.wounds`. |
| `impactBreakdown` | `PhaseBreakdown | null` | Presente solo si `attackType === "melee" && charged && chargePhase === "impact_and_clash"`. |
| `clashBreakdown` | `PhaseBreakdown | null` | Presente solo si `attackType === "melee" && charged && chargePhase === "impact_and_clash"`. |
| `effectiveStats` | `EffectiveStatsSummary` | Resumen de los valores efectivos aplicados en la tirada. |
| `executionMs` | `number` | Tiempo de cálculo en milisegundos (diagnóstico de `SC-002`). |
| `configSignature` | `string` | Huella serializada del estado con el que se ejecutó (permite derivar `isStale`). |

## 3. Reglas de transición de estado

1. **Cambio de facción** (`factionId` cambia): resetea `unitId = null`, `baseUnit = null`, `statsOverride = null`, `rulesOverride = []`.
2. **Selección de unidad** (`unitId` cambia): clona en profundidad `baseUnit.stats` → `statsOverride`, `baseUnit.specialRules` → `rulesOverride`, ajusta `standCount = baseUnit.size.default` y reajusta `engagedStands`/`supportStands`/`clearShotStands`/`effectiveRangeStands` si superan el nuevo `standCount`.
3. **Restaurar unidad** (*Reset*): vuelve `statsOverride` y `rulesOverride` a los valores de `baseUnit` (mantiene el `standCount` actual o vuelve al defecto; por defecto restaurar estadísticas y reglas sin perder la configuración de combate, con indicación clara).
4. **Activar `Carga` (`charged: false → true`)**: establece `inspired = true` automáticamente (el usuario puede desmarcarlo sin que se reactive automáticamente hasta volver a desactivar/activar `charged`).
5. **Reducir `standCount` del atacante**: recorta `engagedStands` / `supportStands` / `clearShotStands` / `effectiveRangeStands` para preservar invariantes `<= standCount`.
6. **Añadir regla especial**: si `ruleId` ya existe en `rulesOverride`, no se duplica (en reglas parametrizables se actualiza `value` o se avisa).
7. **Vigencia de resultados**: `isStale = lastResult !== null && lastResult.configSignature !== currentConfigSignature`.
