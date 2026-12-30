import { describe, expect, it } from 'vitest';
import {
  computeConfigSignature,
  createSeededRng,
  resolvePhaseStats,
  resolveSingleCombatPhase,
  runSimulation,
} from '../../../src/engine';
import type { SimulationInput } from '../../../src/types/simulation';

function makeInput(overrides: Partial<SimulationInput> = {}): SimulationInput {
  return {
    attacker: {
      stats: { march: 5, volley: 2, clash: 3, attacks: 4, wounds: 4, resolve: 3, defense: 2, evasion: 0 },
      standCount: 3,
      unitClass: 'infantry',
      rules: [],
    },
    defender: {
      stats: { march: 5, volley: 0, clash: 2, attacks: 4, wounds: 4, resolve: 3, defense: 2, evasion: 0 },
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
      iterations: 20000,
    },
    specialRulesById: new Map(),
    ...overrides,
  };
}

describe('combatPhases & simulate (Conquest TLAoK 2026)', () => {
  it('converge con la esperanza matemática exacta en un combate base sin reglas (SC-004, SC-005)', () => {
    // 3 stands * 4 attacks = 12 dados
    // Clash 3 -> P(hit) = 3/6 = 0.5 -> E[hits] = 6.00
    // Defense 2 -> P(fail save) = 4/6 -> E[attackWounds] = 4.00
    // Resolve 3 -> P(fail morale) = 3/6 = 0.5 -> E[moraleWounds] = 2.00
    // E[totalWounds] = 6.00
    const input = makeInput();
    const res = runSimulation(input, createSeededRng(42));

    expect(res.avgHits).toBeCloseTo(6.0, 1);
    expect(res.avgAttackWounds).toBeCloseTo(4.0, 1);
    expect(res.avgMoraleWounds).toBeCloseTo(2.0, 1);
    expect(res.avgTotalWounds).toBeCloseTo(res.avgAttackWounds + res.avgMoraleWounds, 9);
    expect(res.impactBreakdown).toBeNull();
    expect(res.clashBreakdown).toBeNull();
  });

  it('respeta la excepción oficial de Defensa: con Defense=0 y Evasion=0 un 1 natural NO salva (p. 40)', () => {
    const input = makeInput();
    input.attacker.stats.clash = 3;
    input.defender.stats.defense = 0;
    input.defender.stats.evasion = 0;

    const res = runSimulation(input, createSeededRng(123));
    expect(res.avgAttackWounds).toBeCloseTo(res.avgHits, 9);
  });

  it('Impact Attacks incluyen todos los stands y en Impact+Clash producen desglose separado', () => {
    const input = makeInput();
    input.attacker.standCount = 4;
    input.attacker.rules = [{ ruleId: 'impact', value: 2 }];
    input.combat.engagedStands = 2;
    input.combat.supportStands = 2;
    input.combat.charged = true;
    input.combat.chargePhase = 'impact_and_clash';
    input.combat.iterations = 5000;

    const res = runSimulation(input, createSeededRng(7));
    expect(res.impactBreakdown).not.toBeNull();
    expect(res.clashBreakdown).not.toBeNull();
    expect(res.impactBreakdown!.avgDiceRolled).toBe(8); // 4 stands * Impact(2)
    expect(res.clashBreakdown!.avgDiceRolled).toBeLessThanOrEqual(10); // 2*4 + 2*1 (0 if wiped in Impact)
    expect(res.avgTotalWounds).toBeCloseTo(
      res.impactBreakdown!.avgTotalWounds + res.clashBreakdown!.avgTotalWounds,
      9
    );
  });

  it('Volley aplica +1 Barrage en Effective Range y provoca 0 heridas por moral (p. 41)', () => {
    const input = makeInput();
    input.combat.attackType = 'ranged';
    input.attacker.stats.volley = 3;
    input.attacker.rules = [{ ruleId: 'barrage', value: 2, range: 18 }];
    input.combat.clearShotStands = 3;
    input.combat.effectiveRangeStands = 2; // 1 stand * 2 + 2 stands * (2+1) = 8 dados
    input.combat.iterations = 10000;

    const stats = resolvePhaseStats(input, 'volley', input.defender.standCount);
    const single = resolveSingleCombatPhase(input, 'volley', stats, createSeededRng(1));
    expect(single.diceRolled).toBe(8);

    const res = runSimulation(input, createSeededRng(99));
    expect(res.avgHits).toBeCloseTo(4.0, 1); // 8 * 3/6
    expect(res.avgMoraleWounds).toBe(0);
    expect(res.avgTotalWounds).toBeCloseTo(res.avgAttackWounds, 9);
  });

  it('con 0 stands participantes devuelve 0 en todas las métricas sin errores ni NaN', () => {
    const input = makeInput();
    input.combat.engagedStands = 0;
    input.combat.supportStands = 0;
    input.combat.iterations = 100;
    const res = runSimulation(input, createSeededRng(5));
    expect(res.avgHits).toBe(0);
    expect(res.avgAttackWounds).toBe(0);
    expect(res.avgMoraleWounds).toBe(0);
    expect(res.avgTotalWounds).toBe(0);
    expect(res.avgStandsDestroyed).toBe(0);
    expect(res.wipeoutProbability).toBe(0);
  });

  it('valida rango de iteraciones (1..500000) y es determinista con semilla', () => {
    const bad = makeInput();
    bad.combat.iterations = 0;
    expect(() => runSimulation(bad)).toThrow();

    bad.combat.iterations = 500001;
    expect(() => runSimulation(bad)).toThrow();

    const good = makeInput();
    good.combat.iterations = 1000;
    const a = runSimulation(good, createSeededRng(777));
    const b = runSimulation(good, createSeededRng(777));
    expect(a.avgTotalWounds).toBe(b.avgTotalWounds);
    expect(computeConfigSignature(good)).toBe(a.configSignature);
  });

  it('ejecuta 10.000 iteraciones en menos de 1000 ms (SC-002)', () => {
    const input = makeInput();
    input.combat.iterations = 10000;
    input.combat.charged = true;
    input.combat.chargePhase = 'impact_and_clash';
    input.attacker.rules = [
      { ruleId: 'impact', value: 2 },
      { ruleId: 'cleave', value: 1 },
      { ruleId: 'flurry' },
    ];
    const res = runSimulation(input, createSeededRng(2026));
    expect(res.executionMs).toBeLessThan(1000);
  });
});
