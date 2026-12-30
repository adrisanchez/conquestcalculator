import type { SpecialRuleDefinition, UnitClass, UnitDefinition, UnitRuleRef, UnitStats } from './catalog';

export type AttackType = 'melee' | 'ranged';

export type AttackArc = 'front' | 'flank' | 'rear';

export type ChargePhaseMode = 'impact_and_clash' | 'impact_only' | 'clash_only';

export type MoraleBehavior = 'normal' | 'reroll_success' | 'auto_fail' | 'none';

export type SaveUsed = 'Defense' | 'Evasion' | 'None';

export type UnitSide = 'attacker' | 'defender';

export interface ActiveUnitState {
  factionId: string | null;
  unitId: string | null;
  baseUnit: UnitDefinition | null;
  standCount: number;
  statsOverride: UnitStats | null;
  rulesOverride: UnitRuleRef[];
  broken: boolean;
}

export interface CombatConfig {
  attackType: AttackType;
  attackArc: AttackArc;
  engagedStands: number;
  supportStands: number;
  clearShotStands: number;
  effectiveRangeStands: number;
  cover: boolean;
  charged: boolean;
  chargePhase: ChargePhaseMode;
  inspired: boolean;
  aimed: boolean;
  iterations: number;
}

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

export interface PhaseBreakdown {
  avgDiceRolled: number;
  avgHits: number;
  avgAttackWounds: number;
  avgMoraleWounds: number;
  avgTotalWounds: number;
}

export interface EffectiveStatsSummary {
  attackSkillLabel: 'Clash' | 'Volley';
  effectiveAttackSkill: number;
  rerollsSixesOnHit: boolean;
  effectiveDefense: number;
  effectiveEvasion: number;
  saveUsed: SaveUsed;
  effectiveResolve: number;
  moraleBehavior: MoraleBehavior;
  impactSkill?: number;
  impactDefense?: number;
  appliedNotes: string[];
}

export interface SimulationResult {
  iterations: number;
  avgHits: number;
  avgAttackWounds: number;
  avgMoraleWounds: number;
  avgTotalWounds: number;
  avgStandsDestroyed: number;
  wipeoutProbability: number;
  impactBreakdown: PhaseBreakdown | null;
  clashBreakdown: PhaseBreakdown | null;
  effectiveStats: EffectiveStatsSummary;
  executionMs: number;
  configSignature: string;
}

export const DEFAULT_ITERATIONS = 10000;
export const MIN_ITERATIONS = 1;
export const MAX_ITERATIONS = 500000;

