import type { RuleEffect, SpecialRuleDefinition, UnitRuleRef } from '../types/catalog';
import type { AttackArc, SimulationParticipant } from '../types/simulation';

export type PhaseKind = 'clash' | 'impact' | 'volley';

export interface ResolvedRuleFlags {
  // Valores numéricos máximos según regla de apilamiento Rule (X) + Rule (+X)
  cleave: number;
  brutalImpact: number;
  armorPiercing: number;
  hardened: number;
  terrifying: number;
  impact: number;
  support: number;
  barrage: number;
  barrageRange: number;
  tenacious: number;
  indomitable: number;
  bastion: number;

  // Modificadores de estadísticas
  clashBonus: number;
  volleyBonus: number;
  attacksBonus: number;
  defenseBonus: number;
  evasionBonus: number;
  resolveBonus: number;

  // Flags booleanos universales
  shield: boolean;
  phalanx: boolean;
  flurry: boolean;
  relentlessBlows: boolean;
  rapidVolley: boolean;
  torrentialFire: boolean;
  rerollHitFail: boolean;
  rerollHit6: boolean;
  rerollDef6: boolean;
  rerollDefFail: boolean;
  deadlyBlades: boolean;
  deadlyShot: boolean;
  flawlessStrikes: boolean;
  preciseShot: boolean;
  smite: boolean;
  linebreaker: boolean;
  oblivious: boolean;
  ironDiscipline: boolean;
  fearless: boolean;
  dauntless: boolean;
  deadshots: boolean;
  dread: boolean;
  parry: boolean;
  sureshot: boolean;
  longshot: boolean;
  looseFormation: boolean;
  brittle: boolean;
  counterAttack: boolean;
  opportunists: boolean;
  fiendHunter: boolean;
  gloriousCharge: boolean;
  fury: boolean;
  shock: boolean;
  arcingFire: boolean;
  aimedShot: boolean;
}

export function createEmptyRuleFlags(): ResolvedRuleFlags {
  return {
    cleave: 0,
    brutalImpact: 0,
    armorPiercing: 0,
    hardened: 0,
    terrifying: 0,
    impact: 0,
    support: 0,
    barrage: 0,
    barrageRange: 0,
    tenacious: 0,
    indomitable: 0,
    bastion: 0,
    clashBonus: 0,
    volleyBonus: 0,
    attacksBonus: 0,
    defenseBonus: 0,
    evasionBonus: 0,
    resolveBonus: 0,
    shield: false,
    phalanx: false,
    flurry: false,
    relentlessBlows: false,
    rapidVolley: false,
    torrentialFire: false,
    rerollHitFail: false,
    rerollHit6: false,
    rerollDef6: false,
    rerollDefFail: false,
    deadlyBlades: false,
    deadlyShot: false,
    flawlessStrikes: false,
    preciseShot: false,
    smite: false,
    linebreaker: false,
    oblivious: false,
    ironDiscipline: false,
    fearless: false,
    dauntless: false,
    deadshots: false,
    dread: false,
    parry: false,
    sureshot: false,
    longshot: false,
    looseFormation: false,
    brittle: false,
    counterAttack: false,
    opportunists: false,
    fiendHunter: false,
    gloriousCharge: false,
    fury: false,
    shock: false,
    arcingFire: false,
    aimedShot: false,
  };
}

function matchesCondition(
  effect: RuleEffect,
  ctx: {
    phase: PhaseKind;
    charged: boolean;
    attackArc: AttackArc;
    targetUnitClass: SimulationParticipant['unitClass'];
  }
): boolean {
  if (effect.phase && effect.phase !== 'all' && effect.phase !== ctx.phase) {
    return false;
  }
  if (!effect.condition) {
    return true;
  }
  switch (effect.condition) {
    case 'charge':
      return ctx.charged;
    case 'front':
      return ctx.attackArc === 'front';
    case 'flank_or_rear':
      return ctx.attackArc === 'flank' || ctx.attackArc === 'rear';
    case 'vs_monster_or_brute':
      return ctx.targetUnitClass === 'monster' || ctx.targetUnitClass === 'brute';
    case 'effective_range':
      return ctx.phase === 'volley';
    default:
      return true;
  }
}

/**
 * Normaliza un valor Rule (X) respetando la regla oficial de apilamiento (Core Rules 2026 p. 96):
 * - Los valores base X no se apilan: se toma el máximo.
 * - Los modificadores adicionales (+X) se suman sobre el valor máximo.
 */
function applyRuleId(
  flags: ResolvedRuleFlags,
  ruleId: string,
  ref: UnitRuleRef,
  def: SpecialRuleDefinition | undefined,
  additives: Map<string, number>,
  ctx: {
    phase: PhaseKind;
    charged: boolean;
    attackArc: AttackArc;
    targetUnitClass: SimulationParticipant['unitClass'];
  }
): void {
  const val = ref.value ?? 1;
  const id = ruleId.toLowerCase();

  switch (id) {
    case 'cleave':
      flags.cleave = Math.max(flags.cleave, ref.value ?? 1);
      return;
    case 'brutal-impact':
      flags.brutalImpact = Math.max(flags.brutalImpact, ref.value ?? 1);
      return;
    case 'armor-piercing':
      flags.armorPiercing = Math.max(flags.armorPiercing, ref.value ?? 1);
      return;
    case 'hardened':
      flags.hardened = Math.max(flags.hardened, ref.value ?? 1);
      return;
    case 'terrifying':
      flags.terrifying = Math.max(flags.terrifying, ref.value ?? 1);
      return;
    case 'impact':
      flags.impact = Math.max(flags.impact, ref.value ?? 1);
      return;
    case 'support':
      flags.support = Math.max(flags.support, ref.value ?? 1);
      return;
    case 'barrage':
      flags.barrage = Math.max(flags.barrage, ref.value ?? 1);
      if (ref.range !== undefined) {
        flags.barrageRange = Math.max(flags.barrageRange, ref.range);
      }
      return;
    case 'tenacious':
      flags.tenacious = Math.max(flags.tenacious, ref.value ?? 1);
      return;
    case 'indomitable':
      flags.indomitable = Math.max(flags.indomitable, ref.value ?? 1);
      return;
    case 'bastion':
      flags.bastion = Math.max(flags.bastion, ref.value ?? 1);
      return;
    case 'shield':
      flags.shield = true;
      return;
    case 'phalanx':
      flags.phalanx = true;
      return;
    case 'flurry':
      flags.flurry = true;
      return;
    case 'relentless-blows':
      flags.relentlessBlows = true;
      return;
    case 'rapid-volley':
      flags.rapidVolley = true;
      return;
    case 'torrential-fire':
      flags.torrentialFire = true;
      return;
    case 'untouchable':
      flags.rerollDef6 = true;
      return;
    case 'deadly-blades':
      flags.deadlyBlades = true;
      return;
    case 'deadly-shot':
      flags.deadlyShot = true;
      return;
    case 'flawless-strikes':
      flags.flawlessStrikes = true;
      return;
    case 'precise-shot':
      flags.preciseShot = true;
      return;
    case 'smite':
      flags.smite = true;
      return;
    case 'linebreaker':
      flags.linebreaker = true;
      return;
    case 'oblivious':
      flags.oblivious = true;
      return;
    case 'iron-discipline':
      flags.ironDiscipline = true;
      return;
    case 'fearless':
    case 'bravery':
      flags.fearless = true;
      return;
    case 'dauntless':
      flags.dauntless = true;
      return;
    case 'deadshots':
      flags.deadshots = true;
      return;
    case 'dread':
      flags.dread = true;
      return;
    case 'parry':
      flags.parry = true;
      return;
    case 'sureshot':
      flags.sureshot = true;
      return;
    case 'longshot':
      flags.longshot = true;
      return;
    case 'loose-formation':
      flags.looseFormation = true;
      return;
    case 'brittle':
      flags.brittle = true;
      return;
    case 'counter-attack':
      flags.counterAttack = true;
      return;
    case 'opportunists':
      flags.opportunists = true;
      return;
    case 'fiend-hunter':
      flags.fiendHunter = true;
      return;
    case 'glorious-charge':
      flags.gloriousCharge = true;
      return;
    case 'fury':
      flags.fury = true;
      return;
    case 'shock':
      flags.shock = true;
      return;
    case 'arcing-fire':
      flags.arcingFire = true;
      return;
    case 'aimed-shot':
      flags.aimedShot = true;
      return;
    default:
      break;
  }

  // Reglas declarativas de facción o compuestas mediante effects[]
  if (!def || !def.affectsCombat || !def.effects || def.effects.length === 0) {
    return;
  }

  for (const effect of def.effects) {
    if (!matchesCondition(effect, ctx)) {
      continue;
    }
    const effectValue = effect.value ?? val;
    switch (effect.type) {
      case 'cleave':
        additives.set('cleave', (additives.get('cleave') ?? 0) + effectValue);
        break;
      case 'brutal_impact':
        additives.set('brutalImpact', (additives.get('brutalImpact') ?? 0) + effectValue);
        break;
      case 'armor_piercing':
        additives.set('armorPiercing', (additives.get('armorPiercing') ?? 0) + effectValue);
        break;
      case 'hardened':
        additives.set('hardened', (additives.get('hardened') ?? 0) + effectValue);
        break;
      case 'terrifying':
        additives.set('terrifying', (additives.get('terrifying') ?? 0) + effectValue);
        break;
      case 'impact':
        additives.set('impact', (additives.get('impact') ?? 0) + effectValue);
        break;
      case 'support':
        additives.set('support', (additives.get('support') ?? 0) + effectValue);
        break;
      case 'tenacious':
        additives.set('tenacious', (additives.get('tenacious') ?? 0) + effectValue);
        break;
      case 'indomitable':
        additives.set('indomitable', (additives.get('indomitable') ?? 0) + effectValue);
        break;
      case 'bastion':
        additives.set('bastion', (additives.get('bastion') ?? 0) + effectValue);
        break;
      case 'stat_mod':
        if (def.category === 'defense') {
          flags.defenseBonus += effectValue;
        } else if (def.category === 'morale') {
          flags.resolveBonus += effectValue;
        } else if (def.category === 'ranged') {
          flags.volleyBonus += effectValue;
        } else if (def.category === 'melee' || def.category === 'impact') {
          flags.clashBonus += effectValue;
        } else if (def.category === 'offense') {
          flags.attacksBonus += effectValue;
        }
        break;
      case 'flurry':
        flags.flurry = true;
        break;
      case 'relentless_blows':
        flags.relentlessBlows = true;
        break;
      case 'rapid_volley':
        flags.rapidVolley = true;
        break;
      case 'torrential_fire':
        flags.torrentialFire = true;
        break;
      case 'reroll_hit_fail':
        flags.rerollHitFail = true;
        break;
      case 'reroll_hit_6':
        flags.rerollHit6 = true;
        break;
      case 'reroll_def_6':
        flags.rerollDef6 = true;
        break;
      case 'reroll_def_fail':
        flags.rerollDefFail = true;
        break;
      case 'deadly':
        if (ctx.phase === 'volley') {
          flags.deadlyShot = true;
        } else {
          flags.deadlyBlades = true;
        }
        break;
      case 'flawless':
        if (ctx.phase === 'volley') {
          flags.preciseShot = true;
        } else {
          flags.flawlessStrikes = true;
        }
        break;
      case 'smite':
        flags.smite = true;
        break;
      case 'linebreaker':
        flags.linebreaker = true;
        break;
      case 'oblivious':
        flags.oblivious = true;
        break;
      case 'iron_discipline':
        flags.ironDiscipline = true;
        break;
      case 'fearless':
        flags.fearless = true;
        break;
      case 'dauntless':
        flags.dauntless = true;
        break;
      case 'deadshots':
        flags.deadshots = true;
        break;
      case 'dread':
        flags.dread = true;
        break;
      case 'parry':
        flags.parry = true;
        break;
      case 'sureshot':
        flags.sureshot = true;
        break;
      case 'longshot':
        flags.longshot = true;
        break;
      case 'loose_formation':
        flags.looseFormation = true;
        break;
      case 'brittle':
        flags.brittle = true;
        break;
      case 'counter_attack':
        flags.counterAttack = true;
        break;
      case 'opportunists':
        flags.opportunists = true;
        break;
      case 'fiend_hunter':
        flags.fiendHunter = true;
        break;
      case 'glorious_charge':
        flags.gloriousCharge = true;
        break;
      case 'fury':
        flags.fury = true;
        break;
      case 'shock':
        flags.shock = true;
        break;
      case 'arcing_fire':
        flags.arcingFire = true;
        break;
      case 'aimed_shot':
        flags.aimedShot = true;
        break;
      case 'shield':
        flags.shield = true;
        break;
      case 'phalanx':
        flags.phalanx = true;
        break;
      case 'barrage':
        flags.barrage = Math.max(flags.barrage, effectValue);
        break;
      default:
        break;
    }
  }
}

/**
 * Resuelve el conjunto consolidado de reglas especiales activas para un participante y fase.
 */
export function resolveRuleFlags(
  rules: readonly UnitRuleRef[],
  specialRulesById: ReadonlyMap<string, SpecialRuleDefinition>,
  ctx: {
    phase: PhaseKind;
    charged: boolean;
    attackArc: AttackArc;
    targetUnitClass: SimulationParticipant['unitClass'];
  }
): ResolvedRuleFlags {
  const flags = createEmptyRuleFlags();
  const additives = new Map<string, number>();

  for (const ref of rules) {
    const def = specialRulesById.get(ref.ruleId);
    applyRuleId(flags, ref.ruleId, ref, def, additives, ctx);
  }

  // Aplicar bonos aditivos (+X) sobre los máximos Rule (X)
  flags.cleave += additives.get('cleave') ?? 0;
  flags.brutalImpact += additives.get('brutalImpact') ?? 0;
  flags.armorPiercing += additives.get('armorPiercing') ?? 0;
  flags.hardened += additives.get('hardened') ?? 0;
  flags.terrifying += additives.get('terrifying') ?? 0;
  flags.impact += additives.get('impact') ?? 0;
  flags.support += additives.get('support') ?? 0;
  flags.tenacious += additives.get('tenacious') ?? 0;
  flags.indomitable += additives.get('indomitable') ?? 0;
  flags.bastion += additives.get('bastion') ?? 0;

  // Glorious Charge otorga Terrifying (1) durante la carga
  if (flags.gloriousCharge && ctx.charged) {
    flags.terrifying = Math.max(flags.terrifying, 1);
  }

  return flags;
}
