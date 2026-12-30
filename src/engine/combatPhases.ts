import type { SimulationInput } from '../types/simulation';
import { rollD6, type Rng } from './rng';
import type { PhaseKind } from './rulesRegistry';
import type { PhaseResolutionStats } from './resolveStats';

export interface SinglePhaseOutcome {
  diceRolled: number;
  hits: number;
  attackWounds: number;
  moraleWounds: number;
  totalWounds: number;
}

/**
 * Resuelve una tirada individual de ataque (Impact, Clash o Volley) respetando:
 * - Un solo re-roll por dado.
 * - 1 natural siempre éxito y 6 natural siempre fallo en Hit y Morale.
 * - Excepción oficial de Defensa (Core Rules 2026 p. 40): si Defense y Evasion son 0, NO hay éxito ni con 1.
 */
export function resolveSingleCombatPhase(
  input: SimulationInput,
  phase: PhaseKind,
  stats: PhaseResolutionStats,
  rng: Rng
): SinglePhaseOutcome {
  const { attacker, combat } = input;
  const isCharge = combat.attackType === 'melee' && combat.charged;

  // 1. Calcular reserva de dados
  let standardDice = 0;
  let effectiveRangeDice = 0;

  if (phase === 'impact') {
    if (attacker.standCount <= 0 || stats.attackerFlags.looseFormation) {
      return { diceRolled: 0, hits: 0, attackWounds: 0, moraleWounds: 0, totalWounds: 0 };
    }
    const impactPerStand = stats.attackerFlags.impact;
    standardDice = attacker.standCount * impactPerStand;
  } else if (phase === 'clash') {
    const engaged = Math.max(0, Math.min(combat.engagedStands, attacker.standCount));
    const maxSupport = Math.max(0, attacker.standCount - engaged);
    const support = Math.max(0, Math.min(combat.supportStands, maxSupport));
    const furyBonus = isCharge && stats.attackerFlags.fury ? 1 : 0;
    const attacksPerEngaged = Math.max(0, attacker.stats.attacks + stats.attackerFlags.attacksBonus + furyBonus);
    const attacksPerSupport = Math.max(1, stats.attackerFlags.support);
    standardDice = engaged * attacksPerEngaged + support * attacksPerSupport;
  } else {
    // Volley
    const clearStands = Math.max(0, Math.min(combat.clearShotStands, attacker.standCount));
    const effectiveStands = stats.attackerFlags.longshot
      ? clearStands
      : Math.max(0, Math.min(combat.effectiveRangeStands, clearStands));
    const longStands = clearStands - effectiveStands;
    let baseBarrage = stats.attackerFlags.barrage;
    if (baseBarrage <= 0 && attacker.stats.volley > 0) {
      // Respaldo si una unidad editada manualmente tiene Volley > 0 y Attacks > 0 sin regla Barrage
      baseBarrage = 0;
    }
    const effectiveBarrage = baseBarrage > 0 ? baseBarrage + 1 : 0;

    if (baseBarrage > 0) {
      let rawLong = longStands * baseBarrage;
      let rawEff = effectiveStands * effectiveBarrage;
      if (stats.defenderFlags.looseFormation) {
        rawLong = Math.ceil(rawLong / 2);
        rawEff = Math.ceil(rawEff / 2);
      }
      standardDice = rawLong;
      effectiveRangeDice = rawEff;
    }
  }

  const totalDice = standardDice + effectiveRangeDice;
  if (totalDice <= 0) {
    return { diceRolled: 0, hits: 0, attackWounds: 0, moraleWounds: 0, totalWounds: 0 };
  }

  // 2. Tirada de impacto (Hit Rolls)
  let normalHits = 0;
  let naturalOneHits = 0;
  let autoExtraHits = 0;
  let effectiveRangeSuccessfulHits = 0;

  const rollOneHit = (isEffectiveRangeVolley: boolean): void => {
    let roll = rollD6(rng);
    let isHit = roll === 1 || (roll !== 6 && roll <= stats.attackSkill);

    // Un único re-roll como máximo
    if (!isHit) {
      if (stats.rerollFailedHits || (stats.rerollSixesOnHit && roll === 6)) {
        roll = rollD6(rng);
        isHit = roll === 1 || (roll !== 6 && roll <= stats.attackSkill);
      }
    }

    if (isHit) {
      if (roll === 1) {
        naturalOneHits += 1;
        if (stats.relentlessBlowsActive || stats.rapidVolleyActive) {
          autoExtraHits += 1;
        }
      } else {
        normalHits += 1;
      }
      if (isEffectiveRangeVolley) {
        effectiveRangeSuccessfulHits += 1;
      }
    }
  };

  for (let i = 0; i < standardDice; i += 1) {
    rollOneHit(false);
  }
  for (let i = 0; i < effectiveRangeDice; i += 1) {
    rollOneHit(true);
  }

  if (stats.torrentialFireActive && effectiveRangeSuccessfulHits > 0) {
    autoExtraHits += Math.ceil(effectiveRangeSuccessfulHits / 2);
  }

  const totalHits = normalHits + naturalOneHits + autoExtraHits;
  if (totalHits <= 0) {
    return { diceRolled: totalDice, hits: 0, attackWounds: 0, moraleWounds: 0, totalWounds: 0 };
  }

  // 3. Tirada de salvación (Defense / Evasion)
  const regularPoolHits = normalHits + autoExtraHits;
  const fullSaveTarget = Math.max(stats.effectiveDefense, stats.effectiveEvasion);
  const vsOneSaveTarget = stats.canUseDefenseVsNaturalOne
    ? fullSaveTarget
    : stats.effectiveEvasion;

  let defenseSuccesses = 0;
  let defenseFailures = 0;
  let attackWounds = 0;

  const rollOneSave = (target: number): void => {
    // Excepción oficial de Defensa (Core Rules 2026 p. 40):
    // Si Defense y Evasion son 0, NO se puede salvar ni siquiera con 1.
    if (target <= 0) {
      defenseFailures += 1;
      attackWounds += 1;
      return;
    }

    let roll = rollD6(rng);
    let saved = roll === 1 || (roll !== 6 && roll <= target);

    if (!saved) {
      if (stats.defenderFlags.rerollDefFail || (stats.defenderFlags.rerollDef6 && roll === 6)) {
        roll = rollD6(rng);
        saved = roll === 1 || (roll !== 6 && roll <= target);
      }
    }

    if (saved) {
      defenseSuccesses += 1;
    } else {
      defenseFailures += 1;
      attackWounds += stats.deadlyOnFailSix && roll === 6 ? 2 : 1;
    }
  };

  for (let i = 0; i < regularPoolHits; i += 1) {
    rollOneSave(fullSaveTarget);
  }
  for (let i = 0; i < naturalOneHits; i += 1) {
    rollOneSave(vsOneSaveTarget);
  }

  // Brittle: en Clash/Charge, Flank convierte 2 éxitos en fallos; Rear convierte 4 éxitos
  if (
    stats.defenderFlags.brittle &&
    (phase === 'clash' || phase === 'impact') &&
    combat.attackArc !== 'front' &&
    defenseSuccesses > 0
  ) {
    const brittleConvert = Math.min(
      defenseSuccesses,
      combat.attackArc === 'rear' ? 4 : 2
    );
    defenseSuccesses -= brittleConvert;
    defenseFailures += brittleConvert;
    attackWounds += brittleConvert;
  }

  // Tenacious (X): convierte X fallos de defensa en éxitos
  if (stats.defenderFlags.tenacious > 0 && defenseFailures > 0 && attackWounds > 0) {
    const prevented = Math.min(stats.defenderFlags.tenacious, defenseFailures, attackWounds);
    defenseFailures -= prevented;
    attackWounds -= prevented;
  }

  if (attackWounds <= 0) {
    return {
      diceRolled: totalDice,
      hits: totalHits,
      attackWounds: 0,
      moraleWounds: 0,
      totalWounds: 0,
    };
  }

  // 4. Tiradas de moral (Resolve / Morale Tests)
  let moraleWounds = 0;
  if (stats.moraleBehavior !== 'none') {
    let failedMorale = 0;

    if (stats.moraleBehavior === 'auto_fail') {
      failedMorale = attackWounds;
    } else {
      for (let i = 0; i < attackWounds; i += 1) {
        let roll = rollD6(rng);
        let passed = roll === 1 || (roll !== 6 && roll <= stats.effectiveResolve);

        // Flank: re-lanza éxitos de moral (una sola vez)
        if (passed && stats.moraleBehavior === 'reroll_success') {
          roll = rollD6(rng);
          passed = roll === 1 || (roll !== 6 && roll <= stats.effectiveResolve);
        }

        if (!passed) {
          failedMorale += 1;
        }
      }
    }

    // Indomitable (X): convierte X fallos en éxitos (aplica también en Rear)
    if (stats.defenderFlags.indomitable > 0 && failedMorale > 0) {
      failedMorale = Math.max(0, failedMorale - stats.defenderFlags.indomitable);
    }

    // Oblivious: 1 herida por cada 2 Morale Tests fallidos (redondeando hacia arriba)
    if (stats.defenderFlags.oblivious && failedMorale > 0) {
      moraleWounds = Math.ceil(failedMorale / 2);
    } else {
      moraleWounds = failedMorale;
    }
  }

  return {
    diceRolled: totalDice,
    hits: totalHits,
    attackWounds,
    moraleWounds,
    totalWounds: attackWounds + moraleWounds,
  };
}
