import { describe, expect, it } from 'vitest';
import { getStandCountResolveBonus, resolveEffectiveStats } from '../../../src/engine';
import type { SpecialRuleDefinition } from '../../../src/types/catalog';
import type { SimulationInput } from '../../../src/types/simulation';

function makeRulesMap(defs: SpecialRuleDefinition[] = []): Map<string, SpecialRuleDefinition> {
  return new Map(defs.map((d) => [d.id, d]));
}

function makeBaseInput(overrides: Partial<SimulationInput> = {}): SimulationInput {
  return {
    attacker: {
      stats: { march: 5, volley: 2, clash: 3, attacks: 4, wounds: 4, resolve: 3, defense: 2, evasion: 1 },
      standCount: 3,
      unitClass: 'infantry',
      rules: [],
    },
    defender: {
      stats: { march: 5, volley: 1, clash: 2, attacks: 4, wounds: 4, resolve: 3, defense: 2, evasion: 1 },
      standCount: 3,
      unitClass: 'infantry',
      rules: [],
    },
    combat: {
      attackType: 'melee',
      attackArc: 'front',
      engagedStands: 3,
      supportStands: 0,
      clearShotStands: 3,
      effectiveRangeStands: 0,
      cover: false,
      charged: false,
      chargePhase: 'impact_and_clash',
      inspired: false,
      aimed: false,
      iterations: 1000,
    },
    specialRulesById: makeRulesMap(),
    ...overrides,
  };
}

describe('resolveEffectiveStats (Conquest TLAoK 2026)', () => {
  it('aplica bonus de Resolve por número de stands (p. 60) salvo cuando Broken', () => {
    expect(getStandCountResolveBonus(3, false)).toBe(0);
    expect(getStandCountResolveBonus(4, false)).toBe(1);
    expect(getStandCountResolveBonus(6, false)).toBe(1);
    expect(getStandCountResolveBonus(7, false)).toBe(2);
    expect(getStandCountResolveBonus(9, false)).toBe(2);
    expect(getStandCountResolveBonus(10, false)).toBe(3);
    expect(getStandCountResolveBonus(10, true)).toBe(0);
  });

  it('aplica Inspired (+1 Clash) tras otros modificadores y convierte 5+ en re-roll de 6s', () => {
    const input = makeBaseInput();
    input.combat.inspired = true;
    expect(resolveEffectiveStats(input).effectiveAttackSkill).toBe(4);
    expect(resolveEffectiveStats(input).rerollsSixesOnHit).toBe(false);

    input.attacker.stats.clash = 5;
    const highClash = resolveEffectiveStats(input);
    expect(highClash.effectiveAttackSkill).toBe(5);
    expect(highClash.rerollsSixesOnHit).toBe(true);
  });

  it('no aplica Inspired a Impact Attacks y sí respeta Shock en Clash', () => {
    const input = makeBaseInput();
    input.combat.charged = true;
    input.combat.inspired = true;
    input.combat.chargePhase = 'impact_only';
    input.attacker.stats.clash = 3;
    const impactOnly = resolveEffectiveStats(input);
    expect(impactOnly.effectiveAttackSkill).toBe(3);
    expect(impactOnly.rerollsSixesOnHit).toBe(false);

    input.combat.chargePhase = 'clash_only';
    input.attacker.rules = [{ ruleId: 'shock' }];
    const clashWithShock = resolveEffectiveStats(input);
    expect(clashWithShock.effectiveAttackSkill).toBe(5); // 3 + 1 (Shock) + 1 (Inspired)
  });

  it('anula Inspired con Dread salvo si el atacante tiene Dauntless', () => {
    const input = makeBaseInput();
    input.combat.inspired = true;
    input.defender.rules = [{ ruleId: 'dread' }];
    expect(resolveEffectiveStats(input).effectiveAttackSkill).toBe(3);

    input.attacker.rules = [{ ruleId: 'dauntless' }];
    expect(resolveEffectiveStats(input).effectiveAttackSkill).toBe(4);
  });

  it('Phalanx bloquea Inspired pero otorga +1 Def y +1 Resolve en el arco frontal', () => {
    const input = makeBaseInput();
    input.combat.inspired = true;
    input.attacker.rules = [{ ruleId: 'phalanx' }];
    expect(resolveEffectiveStats(input).effectiveAttackSkill).toBe(3);

    input.attacker.rules = [];
    input.defender.rules = [{ ruleId: 'phalanx' }];
    const front = resolveEffectiveStats(input);
    expect(front.effectiveDefense).toBe(3);
    expect(front.effectiveResolve).toBe(4);

    input.combat.attackArc = 'flank';
    const flank = resolveEffectiveStats(input);
    expect(flank.effectiveDefense).toBe(2);
    expect(flank.effectiveResolve).toBe(3);
    expect(flank.moraleBehavior).toBe('reroll_success');
  });

  it('Shield + Linebreaker + Cleave + Hardened interactúan correctamente', () => {
    const input = makeBaseInput();
    input.defender.stats.defense = 3;
    input.defender.rules = [{ ruleId: 'shield' }, { ruleId: 'hardened', value: 1 }];
    input.attacker.rules = [{ ruleId: 'cleave', value: 2 }];

    // Frente: 3 + 1 (Shield) - (2 - 1) = 3
    expect(resolveEffectiveStats(input).effectiveDefense).toBe(3);

    // Con Linebreaker ignora Shield: 3 - (2 - 1) = 2
    input.attacker.rules.push({ ruleId: 'linebreaker' });
    expect(resolveEffectiveStats(input).effectiveDefense).toBe(2);

    // Flanco: Shield no aplica de todos modos
    input.combat.attackArc = 'flank';
    expect(resolveEffectiveStats(input).effectiveDefense).toBe(2);
  });

  it('Smite anula Defense en Clash pero mantiene Evasion', () => {
    const input = makeBaseInput();
    input.attacker.rules = [{ ruleId: 'smite' }];
    input.defender.stats.defense = 4;
    input.defender.stats.evasion = 2;
    const summary = resolveEffectiveStats(input);
    expect(summary.effectiveDefense).toBe(0);
    expect(summary.effectiveEvasion).toBe(2);
    expect(summary.saveUsed).toBe('Evasion');
  });

  it('Rear provoca fallo automático de moral salvo Iron Discipline; Volley nunca provoca moral', () => {
    const input = makeBaseInput();
    input.combat.attackArc = 'rear';
    expect(resolveEffectiveStats(input).moraleBehavior).toBe('auto_fail');

    input.defender.rules = [{ ruleId: 'iron-discipline' }];
    expect(resolveEffectiveStats(input).moraleBehavior).toBe('normal');

    input.defender.rules = [];
    input.combat.attackType = 'ranged';
    expect(resolveEffectiveStats(input).moraleBehavior).toBe('none');
  });

  it('Terrifying reduce Resolve salvo si el defensor tiene Fearless', () => {
    const input = makeBaseInput();
    input.attacker.rules = [{ ruleId: 'terrifying', value: 2 }];
    expect(resolveEffectiveStats(input).effectiveResolve).toBe(1);

    input.defender.rules = [{ ruleId: 'fearless' }];
    expect(resolveEffectiveStats(input).effectiveResolve).toBe(3);
  });
});
