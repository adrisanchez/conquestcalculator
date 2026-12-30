export { createSeededRng, defaultRng, rollD6, type Rng } from './rng';
export { resolveRuleFlags, createEmptyRuleFlags, type PhaseKind, type ResolvedRuleFlags } from './rulesRegistry';
export {
  resolveEffectiveStats,
  resolvePhaseStats,
  getStandCountResolveBonus,
  type PhaseResolutionStats,
} from './resolveStats';
export { resolveSingleCombatPhase, type SinglePhaseOutcome } from './combatPhases';
export {
  runSimulation,
  validateSimulationInput,
  computeConfigSignature,
} from './simulate';

