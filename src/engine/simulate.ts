import {
  MAX_ITERATIONS,
  MIN_ITERATIONS,
  type PhaseBreakdown,
  type SimulationInput,
  type SimulationResult,
} from '../types/simulation';
import { resolveSingleCombatPhase } from './combatPhases';
import { defaultRng, type Rng } from './rng';
import { resolveEffectiveStats, resolvePhaseStats } from './resolveStats';

/**
 * Valida la entrada de simulación y devuelve una lista de errores legibles en español.
 */
export function validateSimulationInput(input: SimulationInput): string[] {
  const errors: string[] = [];
  const { iterations } = input.combat;

  if (!Number.isInteger(iterations) || iterations < MIN_ITERATIONS || iterations > MAX_ITERATIONS) {
    errors.push(
      `El número de iteraciones debe ser un entero entre ${MIN_ITERATIONS.toLocaleString('es-ES')} y ${MAX_ITERATIONS.toLocaleString('es-ES')}.`
    );
  }
  if (input.attacker.standCount < 0) {
    errors.push('El tamaño de la unidad atacante no puede ser negativo.');
  }
  if (input.defender.standCount < 1) {
    errors.push('El tamaño de la unidad defensora debe ser al menos 1 stand.');
  }
  if (input.defender.stats.wounds < 1) {
    errors.push('Las heridas por stand del defensor deben ser al menos 1.');
  }

  return errors;
}

/**
 * Calcula una firma determinista de la configuración para detectar resultados desactualizados (isStale).
 */
export function computeConfigSignature(input: SimulationInput): string {
  const sortRules = (rules: readonly { ruleId: string; value?: number; range?: number }[]) =>
    [...rules]
      .sort((a, b) => a.ruleId.localeCompare(b.ruleId))
      .map((r) => `${r.ruleId}:${r.value ?? ''}:${r.range ?? ''}`);

  return JSON.stringify({
    a: {
      s: input.attacker.stats,
      n: input.attacker.standCount,
      c: input.attacker.unitClass,
      r: sortRules(input.attacker.rules),
    },
    d: {
      s: input.defender.stats,
      n: input.defender.standCount,
      c: input.defender.unitClass,
      b: Boolean(input.defender.broken),
      r: sortRules(input.defender.rules),
    },
    k: input.combat,
  });
}

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

/**
 * Ejecuta la simulación Monte Carlo pura para Conquest TLAoK v2.0 (2026 Post-Adepticon).
 */
export function runSimulation(input: SimulationInput, rng: Rng = defaultRng): SimulationResult {
  const errors = validateSimulationInput(input);
  if (errors.length > 0) {
    throw new Error(errors.join(' '));
  }

  const start = nowMs();
  const iterations = input.combat.iterations;
  const defenderWoundsPerStand = input.defender.stats.wounds;
  const defenderTotalWoundsPool = input.defender.standCount * defenderWoundsPerStand;
  const isCharge = input.combat.attackType === 'melee' && input.combat.charged;
  const isCombinedCharge = isCharge && input.combat.chargePhase === 'impact_and_clash';

  // Acumuladores primitivos (evita crear objetos por iteración)
  let sumHits = 0;
  let sumAttackWounds = 0;
  let sumMoraleWounds = 0;
  let sumTotalWounds = 0;
  let sumStandsDestroyed = 0;
  let wipeouts = 0;

  let impDice = 0;
  let impHits = 0;
  let impAttack = 0;
  let impMorale = 0;
  let impTotal = 0;

  let clDice = 0;
  let clHits = 0;
  let clAttack = 0;
  let clMorale = 0;
  let clTotal = 0;

  if (input.combat.attackType === 'ranged') {
    const volleyStats = resolvePhaseStats(input, 'volley', input.defender.standCount);
    for (let i = 0; i < iterations; i += 1) {
      const outcome = resolveSingleCombatPhase(input, 'volley', volleyStats, rng);
      sumHits += outcome.hits;
      sumAttackWounds += outcome.attackWounds;
      sumMoraleWounds += outcome.moraleWounds;
      sumTotalWounds += outcome.totalWounds;
      const standsLost = Math.min(
        input.defender.standCount,
        Math.floor(outcome.totalWounds / defenderWoundsPerStand)
      );
      sumStandsDestroyed += standsLost;
      if (outcome.totalWounds >= defenderTotalWoundsPool) {
        wipeouts += 1;
      }
    }
  } else if (isCharge && input.combat.chargePhase === 'impact_only') {
    const impactStats = resolvePhaseStats(input, 'impact', input.defender.standCount);
    for (let i = 0; i < iterations; i += 1) {
      const outcome = resolveSingleCombatPhase(input, 'impact', impactStats, rng);
      sumHits += outcome.hits;
      sumAttackWounds += outcome.attackWounds;
      sumMoraleWounds += outcome.moraleWounds;
      sumTotalWounds += outcome.totalWounds;
      const standsLost = Math.min(
        input.defender.standCount,
        Math.floor(outcome.totalWounds / defenderWoundsPerStand)
      );
      sumStandsDestroyed += standsLost;
      if (outcome.totalWounds >= defenderTotalWoundsPool) {
        wipeouts += 1;
      }
    }
  } else if (isCombinedCharge) {
    const impactStats = resolvePhaseStats(input, 'impact', input.defender.standCount);
    // Caché de clashStats por número de stands supervivientes del defensor (evita recomputar en cada iteración)
    const clashStatsCache = new Map<number, ReturnType<typeof resolvePhaseStats>>();
    const getClashStats = (remainingStands: number) => {
      let cached = clashStatsCache.get(remainingStands);
      if (!cached) {
        cached = resolvePhaseStats(input, 'clash', remainingStands);
        clashStatsCache.set(remainingStands, cached);
      }
      return cached;
    };

    for (let i = 0; i < iterations; i += 1) {
      const impact = resolveSingleCombatPhase(input, 'impact', impactStats, rng);
      impDice += impact.diceRolled;
      impHits += impact.hits;
      impAttack += impact.attackWounds;
      impMorale += impact.moraleWounds;
      impTotal += impact.totalWounds;

      const standsLostInImpact = Math.floor(impact.totalWounds / defenderWoundsPerStand);
      const remainingStands = Math.max(0, input.defender.standCount - standsLostInImpact);

      let clashHits = 0;
      let clashAttack = 0;
      let clashMorale = 0;
      let clashTotal = 0;
      let clashDice = 0;

      if (remainingStands > 0) {
        const clashStats = getClashStats(remainingStands);
        const clash = resolveSingleCombatPhase(input, 'clash', clashStats, rng);
        clashDice = clash.diceRolled;
        clashHits = clash.hits;
        clashAttack = clash.attackWounds;
        clashMorale = clash.moraleWounds;
        clashTotal = clash.totalWounds;
      }

      clDice += clashDice;
      clHits += clashHits;
      clAttack += clashAttack;
      clMorale += clashMorale;
      clTotal += clashTotal;

      const iterHits = impact.hits + clashHits;
      const iterAttack = impact.attackWounds + clashAttack;
      const iterMorale = impact.moraleWounds + clashMorale;
      const iterTotal = impact.totalWounds + clashTotal;

      sumHits += iterHits;
      sumAttackWounds += iterAttack;
      sumMoraleWounds += iterMorale;
      sumTotalWounds += iterTotal;

      const standsLost = Math.min(
        input.defender.standCount,
        Math.floor(iterTotal / defenderWoundsPerStand)
      );
      sumStandsDestroyed += standsLost;
      if (iterTotal >= defenderTotalWoundsPool) {
        wipeouts += 1;
      }
    }
  } else {
    const clashStats = resolvePhaseStats(input, 'clash', input.defender.standCount);
    for (let i = 0; i < iterations; i += 1) {
      const outcome = resolveSingleCombatPhase(input, 'clash', clashStats, rng);
      sumHits += outcome.hits;
      sumAttackWounds += outcome.attackWounds;
      sumMoraleWounds += outcome.moraleWounds;
      sumTotalWounds += outcome.totalWounds;
      const standsLost = Math.min(
        input.defender.standCount,
        Math.floor(outcome.totalWounds / defenderWoundsPerStand)
      );
      sumStandsDestroyed += standsLost;
      if (outcome.totalWounds >= defenderTotalWoundsPool) {
        wipeouts += 1;
      }
    }
  }

  const impactBreakdown: PhaseBreakdown | null = isCombinedCharge
    ? {
        avgDiceRolled: impDice / iterations,
        avgHits: impHits / iterations,
        avgAttackWounds: impAttack / iterations,
        avgMoraleWounds: impMorale / iterations,
        avgTotalWounds: impTotal / iterations,
      }
    : null;

  const clashBreakdown: PhaseBreakdown | null = isCombinedCharge
    ? {
        avgDiceRolled: clDice / iterations,
        avgHits: clHits / iterations,
        avgAttackWounds: clAttack / iterations,
        avgMoraleWounds: clMorale / iterations,
        avgTotalWounds: clTotal / iterations,
      }
    : null;

  const executionMs = Math.max(0, nowMs() - start);

  return {
    iterations,
    avgHits: sumHits / iterations,
    avgAttackWounds: sumAttackWounds / iterations,
    avgMoraleWounds: sumMoraleWounds / iterations,
    avgTotalWounds: sumTotalWounds / iterations,
    avgStandsDestroyed: sumStandsDestroyed / iterations,
    wipeoutProbability: (wipeouts / iterations) * 100,
    impactBreakdown,
    clashBreakdown,
    effectiveStats: resolveEffectiveStats(input),
    executionMs,
    configSignature: computeConfigSignature(input),
  };
}

