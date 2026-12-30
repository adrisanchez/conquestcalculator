import type { EffectiveStatsSummary, MoraleBehavior, SaveUsed, SimulationInput } from '../types/simulation';
import { resolveRuleFlags, type PhaseKind, type ResolvedRuleFlags } from './rulesRegistry';

export interface PhaseResolutionStats {
  attackSkill: number;
  rerollSixesOnHit: boolean;
  rerollFailedHits: boolean;
  relentlessBlowsActive: boolean;
  rapidVolleyActive: boolean;
  torrentialFireActive: boolean;
  effectiveDefense: number;
  effectiveEvasion: number;
  saveUsed: SaveUsed;
  canUseDefenseVsNaturalOne: boolean;
  deadlyOnFailSix: boolean;
  effectiveResolve: number;
  moraleBehavior: MoraleBehavior;
  armorReduction: number;
  attackerFlags: ResolvedRuleFlags;
  defenderFlags: ResolvedRuleFlags;
  notes: string[];
}

function clampStat(value: number, min = 0, max = 6): number {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

/**
 * Bonus de Resolve por número de stands del defensor (Core Rules 2026 p. 60).
 * Se aplica antes de otros modificadores salvo si el regimiento está Broken.
 */
export function getStandCountResolveBonus(standCount: number, broken: boolean): number {
  if (broken) return 0;
  if (standCount >= 10) return 3;
  if (standCount >= 7) return 2;
  if (standCount >= 4) return 1;
  return 0;
}

/**
 * Calcula las estadísticas efectivas exactas de una fase (impact, clash o volley)
 * dado el número actual de stands supervivientes del defensor.
 */
export function resolvePhaseStats(
  input: SimulationInput,
  phase: PhaseKind,
  defenderRemainingStands: number
): PhaseResolutionStats {
  const { attacker, defender, combat, specialRulesById } = input;
  const isCharge = combat.attackType === 'melee' && combat.charged;
  const notes: string[] = [];

  const attackerFlags = resolveRuleFlags(attacker.rules, specialRulesById, {
    phase,
    charged: isCharge,
    attackArc: combat.attackArc,
    targetUnitClass: defender.unitClass,
  });

  const defenderFlags = resolveRuleFlags(defender.rules, specialRulesById, {
    phase,
    charged: isCharge,
    attackArc: combat.attackArc,
    targetUnitClass: attacker.unitClass,
  });

  let attackSkill = phase === 'volley' ? attacker.stats.volley : attacker.stats.clash;
  let rerollSixesOnHit = attackerFlags.rerollHit6;
  let rerollFailedHits = attackerFlags.rerollHitFail;

  // Modificadores ofensivos previos a Inspired / Aimed Shot
  if (phase === 'clash') {
    attackSkill += attackerFlags.clashBonus;
    if (isCharge && attackerFlags.shock) {
      attackSkill += 1;
      notes.push('Shock (+1 Clash en carga)');
    }
  } else if (phase === 'impact') {
    attackSkill += attackerFlags.clashBonus;
    if (isCharge && attackerFlags.gloriousCharge) {
      attackSkill += 1;
      notes.push('Glorious Charge (+1 Clash en Impact)');
    }
  } else {
    attackSkill += attackerFlags.volleyBonus;
    if (combat.cover && !attackerFlags.sureshot) {
      attackSkill -= 1;
      notes.push('Cover (-1 Volley)');
    } else if (combat.cover && attackerFlags.sureshot) {
      notes.push('Sureshot ignora Cover');
    }
  }

  // Inspired (Core Rules 2026 pp. 50, 99):
  // Solo afecta a Clash (NO a Impact Attacks ni Volley).
  // Se aplica DESPUÉS de todos los demás modificadores de Clash.
  if (phase === 'clash') {
    const wantsInspired = combat.inspired || attackerFlags.dauntless;
    const dreadBlocks = defenderFlags.dread && !attackerFlags.dauntless;
    const phalanxBlocks = attackerFlags.phalanx;

    if (wantsInspired && !dreadBlocks && !phalanxBlocks) {
      if (attackSkill >= 5) {
        rerollSixesOnHit = true;
        notes.push('Inspired sobre Clash 5+: re-roll de 6s');
      } else if (attackSkill > 0) {
        attackSkill += 1;
        notes.push('Inspired (+1 Clash)');
      }
    } else if (wantsInspired && dreadBlocks) {
      notes.push('Dread anula Inspired');
    } else if (wantsInspired && phalanxBlocks) {
      notes.push('Phalanx impide Inspired');
    }
  }

  // Aimed Shot / Deadshots (Volley)
  if (phase === 'volley') {
    const isAimed = combat.aimed || attackerFlags.deadshots || attackerFlags.aimedShot;
    if (isAimed) {
      if (attackerFlags.arcingFire) {
        notes.push('Arcing Fire (-1 Volley con Aimed Shot)');
      } else if (attackSkill >= 5) {
        rerollSixesOnHit = true;
        notes.push('Aimed Shot sobre Volley 5+: re-roll de 6s');
      } else if (attackSkill > 0) {
        attackSkill += 1;
        notes.push('Aimed Shot (+1 Volley)');
      }
    }
  }

  // Clash 6+ otorga Relentless Blows (p. 46)
  const rawAttackSkill = Math.max(0, attackSkill);
  const clampedAttackSkill = clampStat(rawAttackSkill, 0, 6);
  const relentlessBlowsActive =
    phase === 'clash' && (attackerFlags.relentlessBlows || rawAttackSkill >= 6);
  if (phase === 'clash' && rawAttackSkill >= 6 && !attackerFlags.relentlessBlows) {
    notes.push('Clash 6+: otorga Relentless Blows');
  }

  // Re-rolls de impactos fallidos (anulados por Parry en Clash)
  if (phase === 'clash' && attackerFlags.flurry) {
    rerollFailedHits = true;
  }
  if ((phase === 'clash' || phase === 'volley') && attackerFlags.opportunists && combat.attackArc !== 'front') {
    rerollFailedHits = true;
    notes.push('Opportunists (re-roll fallos vs flanco/retaguardia)');
  }
  if (
    attackerFlags.fiendHunter &&
    (defender.unitClass === 'monster' || defender.unitClass === 'brute')
  ) {
    rerollFailedHits = true;
    notes.push('Fiend Hunter (re-roll fallos vs Monster/Brute)');
  }
  if (phase === 'clash' && defenderFlags.parry && rerollFailedHits) {
    rerollFailedHits = false;
    notes.push('Parry impide re-roll de fallos');
  }

  // Defensa efectiva (Shield, Bastion, Phalanx, Linebreaker, Smite, Cleave/AP/Brutal Impact, Hardened)
  let baseDefense = defender.stats.defense + defenderFlags.defenseBonus;
  const ignoreShieldOrBastion = (phase === 'clash' || phase === 'impact') && attackerFlags.linebreaker;

  if (combat.attackArc === 'front') {
    if (defenderFlags.shield && !ignoreShieldOrBastion) {
      baseDefense += 1;
    } else if (defenderFlags.shield && ignoreShieldOrBastion) {
      notes.push('Linebreaker ignora Shield');
    }
    if (defenderFlags.phalanx) {
      baseDefense += 1;
    }
  }
  if (defenderFlags.bastion > 0 && !ignoreShieldOrBastion) {
    baseDefense += defenderFlags.bastion;
  } else if (defenderFlags.bastion > 0 && ignoreShieldOrBastion) {
    notes.push('Linebreaker ignora Bastion');
  }

  let rawArmorReduction = 0;
  if (phase === 'clash') {
    rawArmorReduction = attackerFlags.cleave;
  } else if (phase === 'impact') {
    rawArmorReduction = attackerFlags.brutalImpact;
  } else if (phase === 'volley') {
    rawArmorReduction = attackerFlags.armorPiercing;
  }

  const armorReduction = Math.max(0, rawArmorReduction - defenderFlags.hardened);
  if (rawArmorReduction > 0 && defenderFlags.hardened > 0) {
    notes.push(`Hardened (${defenderFlags.hardened}) reduce penetración`);
  }

  let effectiveDefense = clampStat(baseDefense - armorReduction, 0, 6);
  if (phase === 'clash' && attackerFlags.smite) {
    effectiveDefense = 0;
    notes.push('Smite anula Defense en Clash');
  }

  const effectiveEvasion = clampStat(defender.stats.evasion + defenderFlags.evasionBonus, 0, 6);

  let saveUsed: SaveUsed = 'None';
  if (effectiveDefense > 0 && effectiveDefense >= effectiveEvasion) {
    saveUsed = 'Defense';
  } else if (effectiveEvasion > 0) {
    saveUsed = 'Evasion';
  }

  const canUseDefenseVsNaturalOne =
    phase === 'volley'
      ? !attackerFlags.preciseShot
      : phase === 'clash'
        ? !attackerFlags.flawlessStrikes
        : true;

  const deadlyOnFailSix =
    phase === 'volley'
      ? attackerFlags.deadlyShot
      : phase === 'clash'
        ? attackerFlags.deadlyBlades
        : false;

  // Moral / Resolve (Core Rules 2026 pp. 46, 60)
  const standBonus = getStandCountResolveBonus(defenderRemainingStands, Boolean(defender.broken));
  let effectiveResolve = defender.stats.resolve + standBonus;

  if (!defender.broken) {
    effectiveResolve += defenderFlags.resolveBonus;
    if (combat.attackArc === 'front' && defenderFlags.phalanx) {
      effectiveResolve += 1;
    }
  } else if (defenderRemainingStands >= 4) {
    notes.push('Broken ignora bonos positivos de Resolve');
  }

  if (attackerFlags.terrifying > 0 && !defenderFlags.fearless) {
    effectiveResolve -= attackerFlags.terrifying;
  } else if (attackerFlags.terrifying > 0 && defenderFlags.fearless) {
    notes.push('Fearless ignora Terrifying');
  }

  effectiveResolve = clampStat(effectiveResolve, 0, 6);

  let moraleBehavior: MoraleBehavior = 'normal';
  if (phase === 'volley') {
    moraleBehavior = 'none';
  } else if (combat.attackArc === 'rear' && !defenderFlags.ironDiscipline) {
    moraleBehavior = 'auto_fail';
  } else if (combat.attackArc === 'flank' && !defenderFlags.ironDiscipline) {
    moraleBehavior = 'reroll_success';
  } else if (defenderFlags.ironDiscipline && combat.attackArc !== 'front') {
    notes.push('Iron Discipline protege la moral');
  }

  return {
    attackSkill: clampedAttackSkill,
    rerollSixesOnHit,
    rerollFailedHits,
    relentlessBlowsActive,
    rapidVolleyActive: phase === 'volley' && attackerFlags.rapidVolley,
    torrentialFireActive: phase === 'volley' && attackerFlags.torrentialFire,
    effectiveDefense,
    effectiveEvasion,
    saveUsed,
    canUseDefenseVsNaturalOne,
    deadlyOnFailSix,
    effectiveResolve,
    moraleBehavior,
    armorReduction,
    attackerFlags,
    defenderFlags,
    notes,
  };
}

/**
 * Devuelve el resumen compacto de estadísticas efectivas para la UI y SimulationResult.
 */
export function resolveEffectiveStats(input: SimulationInput): EffectiveStatsSummary {
  const { combat, defender } = input;
  const isCharge = combat.attackType === 'melee' && combat.charged;

  if (combat.attackType === 'ranged') {
    const volleyStats = resolvePhaseStats(input, 'volley', defender.standCount);
    return {
      attackSkillLabel: 'Volley',
      effectiveAttackSkill: volleyStats.attackSkill,
      rerollsSixesOnHit: volleyStats.rerollSixesOnHit,
      effectiveDefense: volleyStats.effectiveDefense,
      effectiveEvasion: volleyStats.effectiveEvasion,
      saveUsed: volleyStats.saveUsed,
      effectiveResolve: volleyStats.effectiveResolve,
      moraleBehavior: volleyStats.moraleBehavior,
      appliedNotes: volleyStats.notes,
    };
  }

  if (isCharge && combat.chargePhase === 'impact_only') {
    const impactStats = resolvePhaseStats(input, 'impact', defender.standCount);
    return {
      attackSkillLabel: 'Clash',
      effectiveAttackSkill: impactStats.attackSkill,
      rerollsSixesOnHit: impactStats.rerollSixesOnHit,
      effectiveDefense: impactStats.effectiveDefense,
      effectiveEvasion: impactStats.effectiveEvasion,
      saveUsed: impactStats.saveUsed,
      effectiveResolve: impactStats.effectiveResolve,
      moraleBehavior: impactStats.moraleBehavior,
      impactSkill: impactStats.attackSkill,
      impactDefense: impactStats.effectiveDefense,
      appliedNotes: impactStats.notes,
    };
  }

  const clashStats = resolvePhaseStats(input, 'clash', defender.standCount);
  if (isCharge && combat.chargePhase === 'impact_and_clash') {
    const impactStats = resolvePhaseStats(input, 'impact', defender.standCount);
    return {
      attackSkillLabel: 'Clash',
      effectiveAttackSkill: clashStats.attackSkill,
      rerollsSixesOnHit: clashStats.rerollSixesOnHit,
      effectiveDefense: clashStats.effectiveDefense,
      effectiveEvasion: clashStats.effectiveEvasion,
      saveUsed: clashStats.saveUsed,
      effectiveResolve: clashStats.effectiveResolve,
      moraleBehavior: clashStats.moraleBehavior,
      impactSkill: impactStats.attackSkill,
      impactDefense: impactStats.effectiveDefense,
      appliedNotes: Array.from(new Set([...impactStats.notes, ...clashStats.notes])),
    };
  }

  return {
    attackSkillLabel: 'Clash',
    effectiveAttackSkill: clashStats.attackSkill,
    rerollsSixesOnHit: clashStats.rerollSixesOnHit,
    effectiveDefense: clashStats.effectiveDefense,
    effectiveEvasion: clashStats.effectiveEvasion,
    saveUsed: clashStats.saveUsed,
    effectiveResolve: clashStats.effectiveResolve,
    moraleBehavior: clashStats.moraleBehavior,
    appliedNotes: clashStats.notes,
  };
}

