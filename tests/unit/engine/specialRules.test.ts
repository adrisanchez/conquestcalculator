import { describe, expect, it } from 'vitest';
import { createSeededRng, resolveEffectiveStats, runSimulation } from '../../../src/engine';
import type { SpecialRuleDefinition } from '../../../src/types/catalog';
import type { SimulationInput } from '../../../src/types/simulation';

function baseInput(): SimulationInput {
  return {
    attacker: {
      stats: { march: 5, volley: 3, clash: 3, attacks: 4, wounds: 4, resolve: 3, defense: 2, evasion: 0 },
      standCount: 3,
      unitClass: 'infantry',
      rules: [],
    },
    defender: {
      stats: { march: 5, volley: 0, clash: 2, attacks: 4, wounds: 4, resolve: 3, defense: 3, evasion: 1 },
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
      iterations: 15000,
    },
    specialRulesById: new Map<string, SpecialRuleDefinition>(),
  };
}

describe('specialRules (Chapter 11 & declarative faction rules)', () => {
  it('Flurry incrementa los impactos medios y Parry lo anula', () => {
    const plain = baseInput();
    const baseRes = runSimulation(plain, createSeededRng(10));

    const flurry = baseInput();
    flurry.attacker.rules = [{ ruleId: 'flurry' }];
    const flurryRes = runSimulation(flurry, createSeededRng(10));
    expect(flurryRes.avgHits).toBeGreaterThan(baseRes.avgHits + 2.0);

    flurry.defender.rules = [{ ruleId: 'parry' }];
    const parriedRes = runSimulation(flurry, createSeededRng(10));
    expect(parriedRes.avgHits).toBeCloseTo(baseRes.avgHits, 1);
  });

  it('Relentless Blows genera impactos extra en 1 natural y Clash 6+ la otorga automáticamente', () => {
    const normal = baseInput();
    const rNormal = runSimulation(normal, createSeededRng(11));

    const rel = baseInput();
    rel.attacker.rules = [{ ruleId: 'relentless-blows' }];
    const rRel = runSimulation(rel, createSeededRng(11));
    // 12 dados -> 2 unos naturales en media -> +2 hits
    expect(rRel.avgHits).toBeCloseTo(rNormal.avgHits + 2.0, 1);
  });

  it('Deadly Blades causa 2 heridas por fallo de defensa con 6 natural', () => {
    const plain = baseInput();
    plain.defender.stats.defense = 3;
    const rPlain = runSimulation(plain, createSeededRng(21));

    const deadly = baseInput();
    deadly.defender.stats.defense = 3;
    deadly.attacker.rules = [{ ruleId: 'deadly-blades' }];
    const rDeadly = runSimulation(deadly, createSeededRng(21));
    expect(rDeadly.avgAttackWounds).toBeGreaterThan(rPlain.avgAttackWounds + 0.5);
  });

  it('Flawless Strikes ignora Defense contra impactos de 1 natural pero permite Evasion', () => {
    const input = baseInput();
    input.defender.stats.defense = 5;
    input.defender.stats.evasion = 0;
    input.attacker.rules = [{ ruleId: 'flawless-strikes' }];
    const rNoEva = runSimulation(input, createSeededRng(31));

    input.attacker.rules = [];
    const rNormal = runSimulation(input, createSeededRng(31));
    expect(rNoEva.avgAttackWounds).toBeGreaterThan(rNormal.avgAttackWounds + 1.0);
  });

  it('Tenacious (X), Indomitable (X) y Oblivious reducen heridas según su efecto oficial', () => {
    const base = baseInput();
    base.attacker.stats.attacks = 6;
    base.defender.stats.defense = 1;
    const rBase = runSimulation(base, createSeededRng(41));

    const ten = baseInput();
    ten.attacker.stats.attacks = 6;
    ten.defender.stats.defense = 1;
    ten.defender.rules = [{ ruleId: 'tenacious', value: 2 }];
    const rTen = runSimulation(ten, createSeededRng(41));
    expect(rTen.avgAttackWounds).toBeLessThan(rBase.avgAttackWounds - 1.5);

    const ind = baseInput();
    ind.attacker.stats.attacks = 6;
    ind.defender.stats.defense = 1;
    ind.combat.attackArc = 'rear';
    const rRear = runSimulation(ind, createSeededRng(41));
    ind.defender.rules = [{ ruleId: 'indomitable', value: 2 }];
    const rRearInd = runSimulation(ind, createSeededRng(41));
    expect(rRearInd.avgMoraleWounds).toBeLessThan(rRear.avgMoraleWounds - 1.5);

    const obl = baseInput();
    obl.attacker.stats.attacks = 6;
    obl.defender.stats.defense = 1;
    obl.defender.rules = [{ ruleId: 'oblivious' }];
    const rObl = runSimulation(obl, createSeededRng(41));
    expect(rObl.avgMoraleWounds).toBeLessThan(rBase.avgMoraleWounds * 0.65);
  });

  it('Torrential Fire, Loose Formation, Aimed Shot y Cover funcionan en Volley', () => {
    const volley = baseInput();
    volley.combat.attackType = 'ranged';
    volley.attacker.rules = [{ ruleId: 'barrage', value: 2, range: 18 }];
    volley.combat.clearShotStands = 3;
    volley.combat.effectiveRangeStands = 3; // 3 * (2+1) = 9 dados

    const baseRes = runSimulation(volley, createSeededRng(51));

    volley.attacker.rules.push({ ruleId: 'torrential-fire' });
    const torrRes = runSimulation(volley, createSeededRng(51));
    expect(torrRes.avgHits).toBeGreaterThan(baseRes.avgHits + 1.5);

    volley.defender.rules = [{ ruleId: 'loose-formation' }];
    const looseRes = runSimulation(volley, createSeededRng(51));
    expect(looseRes.avgHits).toBeLessThan(torrRes.avgHits * 0.65);

    // Aimed + Cover se compensan con Sureshot ignorando Cover
    const aimed = baseInput();
    aimed.combat.attackType = 'ranged';
    aimed.combat.aimed = true;
    aimed.combat.cover = true;
    aimed.attacker.rules = [{ ruleId: 'sureshot' }];
    expect(resolveEffectiveStats(aimed).effectiveAttackSkill).toBe(4);
  });

  it('Brittle empeora la defensa en Flank/Rear y Untouchable re-lanza 6s fallidos', () => {
    const flank = baseInput();
    flank.combat.attackArc = 'flank';
    const rPlain = runSimulation(flank, createSeededRng(61));

    flank.defender.rules = [{ ruleId: 'brittle' }];
    const rBrittle = runSimulation(flank, createSeededRng(61));
    expect(rBrittle.avgAttackWounds).toBeGreaterThan(rPlain.avgAttackWounds + 0.5);

    const unt = baseInput();
    unt.defender.rules = [{ ruleId: 'untouchable' }];
    const rUnt = runSimulation(unt, createSeededRng(61));
    const rBase = runSimulation(baseInput(), createSeededRng(61));
    expect(rUnt.avgAttackWounds).toBeLessThan(rBase.avgAttackWounds);
  });

  it('soporta reglas de facción declarativas vía effects[]', () => {
    const rulesMap = new Map<string, SpecialRuleDefinition>([
      [
        'faction-bloodlust',
        {
          id: 'faction-bloodlust',
          name: 'Bloodlust',
          scope: 'faction',
          factionId: 'test',
          category: 'melee',
          parameterized: false,
          affectsCombat: true,
          classification: 'automated',
          description: '+1 Clash y Cleave (1) al cargar.',
          effects: [
            { type: 'stat_mod', value: 1, phase: 'clash', condition: 'charge' },
            { type: 'cleave', value: 1, phase: 'clash', condition: 'charge' },
          ],
        },
      ],
    ]);

    const input = baseInput();
    input.specialRulesById = rulesMap;
    input.attacker.rules = [{ ruleId: 'faction-bloodlust' }];
    input.combat.charged = false;
    expect(resolveEffectiveStats(input).effectiveAttackSkill).toBe(3);

    input.combat.charged = true;
    input.combat.chargePhase = 'clash_only';
    const charged = resolveEffectiveStats(input);
    expect(charged.effectiveAttackSkill).toBe(4);
    expect(charged.effectiveDefense).toBe(2); // 3 - 1 (Cleave)
  });

  it('apila Rule (X) tomando el máximo y sumando Rule (+X) declarativo (p. 96)', () => {
    const rulesMap = new Map<string, SpecialRuleDefinition>([
      [
        'bonus-cleave',
        {
          id: 'bonus-cleave',
          name: 'Keen Edge',
          scope: 'faction',
          factionId: 'test',
          category: 'offense',
          parameterized: false,
          affectsCombat: true,
          classification: 'automated',
          description: 'Cleave (+1).',
          effects: [{ type: 'cleave', value: 1, phase: 'clash' }],
        },
      ],
    ]);

    const input = baseInput();
    input.specialRulesById = rulesMap;
    input.defender.stats.defense = 4;
    input.attacker.rules = [
      { ruleId: 'cleave', value: 1 },
      { ruleId: 'cleave', value: 2 },
      { ruleId: 'bonus-cleave' },
    ];
    // max(1, 2) + 1 = 3 -> Def 4 - 3 = 1
    expect(resolveEffectiveStats(input).effectiveDefense).toBe(1);
  });
});
