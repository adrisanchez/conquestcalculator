import type { UnitDefinition, UnitRuleRef, UnitStats } from '../types/catalog';
import {
  DEFAULT_ITERATIONS,
  type ActiveUnitState,
  type AttackArc,
  type AttackType,
  type ChargePhaseMode,
  type CombatConfig,
  type SimulationResult,
  type UnitSide,
} from '../types/simulation';

export interface CalculatorState {
  attacker: ActiveUnitState;
  defender: ActiveUnitState;
  combat: CombatConfig;
  lastResult: SimulationResult | null;
  simulationError: string | null;
}

export type CalculatorAction =
  | { type: 'SELECT_FACTION'; side: UnitSide; factionId: string | null }
  | { type: 'SELECT_UNIT'; side: UnitSide; unit: UnitDefinition | null }
  | { type: 'SET_STAND_COUNT'; side: UnitSide; standCount: number }
  | { type: 'UPDATE_STAT'; side: UnitSide; stat: keyof UnitStats; value: number }
  | { type: 'ADD_RULE'; side: UnitSide; rule: UnitRuleRef }
  | { type: 'REMOVE_RULE'; side: UnitSide; ruleId: string }
  | {
      type: 'UPDATE_RULE_PARAM';
      side: UnitSide;
      ruleId: string;
      value?: number;
      range?: number;
    }
  | { type: 'SET_BROKEN'; side: UnitSide; broken: boolean }
  | { type: 'RESET_UNIT'; side: UnitSide }
  | { type: 'SET_ATTACK_TYPE'; attackType: AttackType }
  | { type: 'SET_ATTACK_ARC'; attackArc: AttackArc }
  | { type: 'SET_ENGAGED_STANDS'; engagedStands: number }
  | { type: 'SET_SUPPORT_STANDS'; supportStands: number }
  | { type: 'SET_CLEAR_SHOT_STANDS'; clearShotStands: number }
  | { type: 'SET_EFFECTIVE_RANGE_STANDS'; effectiveRangeStands: number }
  | { type: 'SET_COVER'; cover: boolean }
  | { type: 'SET_CHARGED'; charged: boolean }
  | { type: 'SET_CHARGE_PHASE'; chargePhase: ChargePhaseMode }
  | { type: 'SET_INSPIRED'; inspired: boolean }
  | { type: 'SET_AIMED'; aimed: boolean }
  | { type: 'SET_ITERATIONS'; iterations: number }
  | { type: 'SET_RESULT'; result: SimulationResult | null; error?: string | null };

export function createEmptyUnitState(): ActiveUnitState {
  return {
    factionId: null,
    unitId: null,
    baseUnit: null,
    standCount: 1,
    statsOverride: null,
    rulesOverride: [],
    broken: false,
  };
}

export function createInitialCalculatorState(): CalculatorState {
  return {
    attacker: createEmptyUnitState(),
    defender: createEmptyUnitState(),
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
      iterations: DEFAULT_ITERATIONS,
    },
    lastResult: null,
    simulationError: null,
  };
}

function cloneStats(stats: UnitStats): UnitStats {
  return { ...stats };
}

function cloneRules(rules: readonly UnitRuleRef[]): UnitRuleRef[] {
  return rules.map((r) => ({ ...r }));
}

function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function clampCombatStands(combat: CombatConfig, attackerStandCount: number): CombatConfig {
  const maxStands = Math.max(0, attackerStandCount);
  const engagedStands = clamp(combat.engagedStands, 0, maxStands);
  const maxSupport = Math.max(0, maxStands - engagedStands);
  const supportStands = clamp(combat.supportStands, 0, maxSupport);
  const clearShotStands = clamp(combat.clearShotStands, 0, maxStands);
  const effectiveRangeStands = clamp(combat.effectiveRangeStands, 0, clearShotStands);

  return {
    ...combat,
    engagedStands,
    supportStands,
    clearShotStands,
    effectiveRangeStands,
  };
}

export function isUnitDirty(unit: ActiveUnitState): boolean {
  if (!unit.baseUnit || !unit.statsOverride) return false;
  const baseStats = unit.baseUnit.stats;
  const curStats = unit.statsOverride;
  const statKeys = Object.keys(baseStats) as (keyof UnitStats)[];
  if (statKeys.some((k) => baseStats[k] !== curStats[k])) {
    return true;
  }

  const baseRules = unit.baseUnit.specialRules;
  if (baseRules.length !== unit.rulesOverride.length) {
    return true;
  }
  const sortKey = (r: UnitRuleRef) => `${r.ruleId}:${r.value ?? ''}:${r.range ?? ''}`;
  const a = [...baseRules].map(sortKey).sort();
  const b = [...unit.rulesOverride].map(sortKey).sort();
  return a.some((entry, idx) => entry !== b[idx]);
}

function clampStatValue(stat: keyof UnitStats, value: number): number {
  switch (stat) {
    case 'march':
      return clamp(value, 0, 20);
    case 'attacks':
      return clamp(value, 0, 40);
    case 'wounds':
      return clamp(value, 1, 60);
    case 'volley':
    case 'clash':
    case 'resolve':
    case 'defense':
    case 'evasion':
      return clamp(value, 0, 6);
  }
}

export function calculatorReducer(
  state: CalculatorState,
  action: CalculatorAction
): CalculatorState {
  switch (action.type) {
    case 'SELECT_FACTION': {
      const nextUnit: ActiveUnitState = {
        ...createEmptyUnitState(),
        factionId: action.factionId,
      };
      return {
        ...state,
        [action.side]: nextUnit,
        simulationError: null,
      };
    }

    case 'SELECT_UNIT': {
      if (!action.unit) {
        return {
          ...state,
          [action.side]: {
            ...createEmptyUnitState(),
            factionId: state[action.side].factionId,
          },
          simulationError: null,
        };
      }

      const unit = action.unit;
      const defaultStands = Math.max(1, unit.size.default);
      const nextUnit: ActiveUnitState = {
        factionId: unit.factionId,
        unitId: unit.id,
        baseUnit: unit,
        standCount: defaultStands,
        statsOverride: cloneStats(unit.stats),
        rulesOverride: cloneRules(unit.specialRules),
        broken: false,
      };

      const nextCombat =
        action.side === 'attacker'
          ? {
              ...state.combat,
              engagedStands: Math.min(3, defaultStands),
              supportStands: Math.max(0, defaultStands - Math.min(3, defaultStands)),
              clearShotStands: defaultStands,
              effectiveRangeStands: 0,
            }
          : state.combat;

      return {
        ...state,
        [action.side]: nextUnit,
        combat: nextCombat,
        simulationError: null,
      };
    }

    case 'SET_STAND_COUNT': {
      const minStands = action.side === 'defender' ? 1 : 0;
      const maxStands = 50;
      const nextCount = clamp(action.standCount, minStands, maxStands);
      const nextUnit = { ...state[action.side], standCount: nextCount };
      return {
        ...state,
        [action.side]: nextUnit,
        combat:
          action.side === 'attacker' ? clampCombatStands(state.combat, nextCount) : state.combat,
      };
    }

    case 'UPDATE_STAT': {
      const current = state[action.side];
      if (!current.statsOverride) return state;
      const nextStats: UnitStats = {
        ...current.statsOverride,
        [action.stat]: clampStatValue(action.stat, action.value),
      };
      return {
        ...state,
        [action.side]: { ...current, statsOverride: nextStats },
      };
    }

    case 'ADD_RULE': {
      const current = state[action.side];
      const existingIdx = current.rulesOverride.findIndex((r) => r.ruleId === action.rule.ruleId);
      if (existingIdx >= 0) {
        // Evita duplicados: actualiza parámetros si la regla ya estaba presente
        const updated = current.rulesOverride.map((r, idx) =>
          idx === existingIdx ? { ...r, ...action.rule } : r
        );
        return {
          ...state,
          [action.side]: { ...current, rulesOverride: updated },
        };
      }
      return {
        ...state,
        [action.side]: {
          ...current,
          rulesOverride: [...current.rulesOverride, { ...action.rule }],
        },
      };
    }

    case 'REMOVE_RULE': {
      const current = state[action.side];
      return {
        ...state,
        [action.side]: {
          ...current,
          rulesOverride: current.rulesOverride.filter((r) => r.ruleId !== action.ruleId),
        },
      };
    }

    case 'UPDATE_RULE_PARAM': {
      const current = state[action.side];
      const updated = current.rulesOverride.map((r) => {
        if (r.ruleId !== action.ruleId) return r;
        const next: UnitRuleRef = { ...r };
        if (action.value !== undefined) {
          next.value = clamp(action.value, 0, 20);
        }
        if (action.range !== undefined) {
          next.range = clamp(action.range, 1, 60);
        }
        return next;
      });
      return {
        ...state,
        [action.side]: { ...current, rulesOverride: updated },
      };
    }

    case 'SET_BROKEN': {
      return {
        ...state,
        [action.side]: { ...state[action.side], broken: action.broken },
      };
    }

    case 'RESET_UNIT': {
      const current = state[action.side];
      if (!current.baseUnit) return state;
      return {
        ...state,
        [action.side]: {
          ...current,
          statsOverride: cloneStats(current.baseUnit.stats),
          rulesOverride: cloneRules(current.baseUnit.specialRules),
          broken: false,
        },
      };
    }

    case 'SET_ATTACK_TYPE': {
      return {
        ...state,
        combat: {
          ...state.combat,
          attackType: action.attackType,
        },
      };
    }

    case 'SET_ATTACK_ARC': {
      return {
        ...state,
        combat: {
          ...state.combat,
          attackArc: action.attackArc,
        },
      };
    }

    case 'SET_ENGAGED_STANDS': {
      const maxStands = Math.max(0, state.attacker.standCount);
      const engagedStands = clamp(action.engagedStands, 0, maxStands);
      const maxSupport = Math.max(0, maxStands - engagedStands);
      return {
        ...state,
        combat: {
          ...state.combat,
          engagedStands,
          supportStands: Math.min(state.combat.supportStands, maxSupport),
        },
      };
    }

    case 'SET_SUPPORT_STANDS': {
      const maxSupport = Math.max(0, state.attacker.standCount - state.combat.engagedStands);
      return {
        ...state,
        combat: {
          ...state.combat,
          supportStands: clamp(action.supportStands, 0, maxSupport),
        },
      };
    }

    case 'SET_CLEAR_SHOT_STANDS': {
      const maxStands = Math.max(0, state.attacker.standCount);
      const clearShotStands = clamp(action.clearShotStands, 0, maxStands);
      return {
        ...state,
        combat: {
          ...state.combat,
          clearShotStands,
          effectiveRangeStands: Math.min(state.combat.effectiveRangeStands, clearShotStands),
        },
      };
    }

    case 'SET_EFFECTIVE_RANGE_STANDS': {
      return {
        ...state,
        combat: {
          ...state.combat,
          effectiveRangeStands: clamp(
            action.effectiveRangeStands,
            0,
            state.combat.clearShotStands
          ),
        },
      };
    }

    case 'SET_COVER':
      return { ...state, combat: { ...state.combat, cover: action.cover } };

    case 'SET_CHARGED': {
      // Al activar Carga, marcar Inspired automáticamente por defecto (desmarcable manualmente).
      const autoInspire = action.charged && !state.combat.charged;
      return {
        ...state,
        combat: {
          ...state.combat,
          charged: action.charged,
          inspired: autoInspire ? true : action.charged ? state.combat.inspired : false,
        },
      };
    }

    case 'SET_CHARGE_PHASE':
      return { ...state, combat: { ...state.combat, chargePhase: action.chargePhase } };

    case 'SET_INSPIRED':
      return { ...state, combat: { ...state.combat, inspired: action.inspired } };

    case 'SET_AIMED':
      return { ...state, combat: { ...state.combat, aimed: action.aimed } };

    case 'SET_ITERATIONS':
      return { ...state, combat: { ...state.combat, iterations: action.iterations } };

    case 'SET_RESULT':
      return {
        ...state,
        lastResult: action.result,
        simulationError: action.error ?? null,
      };
  }
}

