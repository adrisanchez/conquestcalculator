import { describe, expect, it } from 'vitest';
import {
  calculatorReducer,
  createInitialCalculatorState,
  isUnitDirty,
} from '../../../src/state/calculatorReducer';
import type { UnitDefinition } from '../../../src/types/catalog';

const SAMPLE_UNIT: UnitDefinition = {
  id: 'hk-men-at-arms',
  factionId: 'hundred-kingdoms',
  name: 'Men-at-Arms',
  unitClass: 'infantry',
  category: 'regiment',
  modelsPerStand: 4,
  size: { min: 3, default: 3, max: 12 },
  stats: { march: 5, volley: 1, clash: 2, attacks: 4, wounds: 4, resolve: 2, defense: 2, evasion: 1 },
  specialRules: [{ ruleId: 'shield' }],
};

describe('calculatorReducer', () => {
  it('limpia la unidad al cambiar de ejército', () => {
    let state = createInitialCalculatorState();
    state = calculatorReducer(state, {
      type: 'SELECT_FACTION',
      side: 'attacker',
      factionId: 'hundred-kingdoms',
    });
    state = calculatorReducer(state, {
      type: 'SELECT_UNIT',
      side: 'attacker',
      unit: SAMPLE_UNIT,
    });
    expect(state.attacker.unitId).toBe('hk-men-at-arms');

    state = calculatorReducer(state, {
      type: 'SELECT_FACTION',
      side: 'attacker',
      factionId: 'dweghom',
    });
    expect(state.attacker.unitId).toBeNull();
    expect(state.attacker.baseUnit).toBeNull();
  });

  it('al activar Charge marca Inspired por defecto y permite desmarcarlo manualmente', () => {
    let state = createInitialCalculatorState();
    state = calculatorReducer(state, { type: 'SET_CHARGED', charged: true });
    expect(state.combat.charged).toBe(true);
    expect(state.combat.inspired).toBe(true);

    state = calculatorReducer(state, { type: 'SET_INSPIRED', inspired: false });
    expect(state.combat.charged).toBe(true);
    expect(state.combat.inspired).toBe(false);
  });

  it('recorta stands participantes cuando disminuye el tamaño del atacante', () => {
    let state = createInitialCalculatorState();
    state = calculatorReducer(state, {
      type: 'SELECT_UNIT',
      side: 'attacker',
      unit: { ...SAMPLE_UNIT, size: { min: 3, default: 6 } },
    });
    state = calculatorReducer(state, { type: 'SET_ENGAGED_STANDS', engagedStands: 4 });
    state = calculatorReducer(state, { type: 'SET_SUPPORT_STANDS', supportStands: 2 });
    state = calculatorReducer(state, { type: 'SET_CLEAR_SHOT_STANDS', clearShotStands: 5 });
    state = calculatorReducer(state, {
      type: 'SET_EFFECTIVE_RANGE_STANDS',
      effectiveRangeStands: 4,
    });

    state = calculatorReducer(state, { type: 'SET_STAND_COUNT', side: 'attacker', standCount: 3 });
    expect(state.combat.engagedStands).toBe(3);
    expect(state.combat.supportStands).toBe(0);
    expect(state.combat.clearShotStands).toBe(3);
    expect(state.combat.effectiveRangeStands).toBe(3);
  });

  it('edita estadísticas/reglas sin duplicar y RESET_UNIT solo afecta al panel elegido', () => {
    let state = createInitialCalculatorState();
    state = calculatorReducer(state, { type: 'SELECT_UNIT', side: 'attacker', unit: SAMPLE_UNIT });
    state = calculatorReducer(state, { type: 'SELECT_UNIT', side: 'defender', unit: SAMPLE_UNIT });

    state = calculatorReducer(state, {
      type: 'UPDATE_STAT',
      side: 'attacker',
      stat: 'attacks',
      value: 6,
    });
    state = calculatorReducer(state, {
      type: 'UPDATE_STAT',
      side: 'defender',
      stat: 'defense',
      value: 4,
    });
    state = calculatorReducer(state, {
      type: 'ADD_RULE',
      side: 'attacker',
      rule: { ruleId: 'cleave', value: 1 },
    });
    state = calculatorReducer(state, {
      type: 'ADD_RULE',
      side: 'attacker',
      rule: { ruleId: 'cleave', value: 2 },
    });

    expect(state.attacker.rulesOverride.filter((r) => r.ruleId === 'cleave')).toHaveLength(1);
    expect(
      state.attacker.rulesOverride.find((r) => r.ruleId === 'cleave')?.value
    ).toBe(2);
    expect(isUnitDirty(state.attacker)).toBe(true);
    expect(isUnitDirty(state.defender)).toBe(true);

    state = calculatorReducer(state, { type: 'RESET_UNIT', side: 'attacker' });
    expect(isUnitDirty(state.attacker)).toBe(false);
    expect(state.attacker.statsOverride?.attacks).toBe(4);
    expect(isUnitDirty(state.defender)).toBe(true);
    expect(state.defender.statsOverride?.defense).toBe(4);
  });
});
