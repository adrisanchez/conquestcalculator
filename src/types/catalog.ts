export type UnitClass = 'infantry' | 'cavalry' | 'brute' | 'monster' | 'chariot';

export type UnitCategory = 'regiment' | 'monster';

export type RuleScope = 'universal' | 'faction';

export type RuleCategory =
  | 'offense'
  | 'defense'
  | 'morale'
  | 'ranged'
  | 'melee'
  | 'impact'
  | 'general';

export type RuleClassification = 'automated' | 'partial-manual' | 'non-combat';

export interface Faction {
  id: string;
  name: string;
  accentColor?: string;
  sourcePdf: string;
}

export interface UnitStats {
  march: number;
  volley: number;
  clash: number;
  attacks: number;
  wounds: number;
  resolve: number;
  defense: number;
  evasion: number;
}

export interface UnitRuleRef {
  ruleId: string;
  value?: number;
  range?: number;
}

export interface UnitSize {
  min: number;
  default: number;
  max?: number;
}

export interface UnitPoints {
  base?: number;
  perStand?: number;
}

export interface UnitDefinition {
  id: string;
  factionId: string;
  name: string;
  unitClass: UnitClass;
  category: UnitCategory;
  modelsPerStand: number;
  size: UnitSize;
  stats: UnitStats;
  specialRules: UnitRuleRef[];
  points?: UnitPoints;
}

export interface RuleEffect {
  type:
    | 'stat_mod'
    | 'cleave'
    | 'brutal_impact'
    | 'armor_piercing'
    | 'hardened'
    | 'terrifying'
    | 'impact'
    | 'support'
    | 'barrage'
    | 'tenacious'
    | 'indomitable'
    | 'bastion'
    | 'shield'
    | 'phalanx'
    | 'flurry'
    | 'relentless_blows'
    | 'rapid_volley'
    | 'torrential_fire'
    | 'reroll_hit_fail'
    | 'reroll_hit_6'
    | 'reroll_def_6'
    | 'reroll_def_fail'
    | 'deadly'
    | 'flawless'
    | 'smite'
    | 'linebreaker'
    | 'oblivious'
    | 'iron_discipline'
    | 'fearless'
    | 'dauntless'
    | 'deadshots'
    | 'dread'
    | 'parry'
    | 'sureshot'
    | 'longshot'
    | 'loose_formation'
    | 'brittle'
    | 'counter_attack'
    | 'opportunists'
    | 'fiend_hunter'
    | 'glorious_charge'
    | 'fury'
    | 'shock'
    | 'arcing_fire'
    | 'aimed_shot';
  value?: number;
  phase?: 'clash' | 'impact' | 'volley' | 'all';
  condition?: 'charge' | 'front' | 'flank_or_rear' | 'effective_range' | 'vs_monster_or_brute';
}

export interface SpecialRuleDefinition {
  id: string;
  name: string;
  labelEs?: string;
  scope: RuleScope;
  factionId?: string;
  category: RuleCategory;
  parameterized: boolean;
  hasRange?: boolean;
  affectsCombat: boolean;
  classification?: RuleClassification;
  description: string;
  handlerKey?: string;
  effects?: RuleEffect[];
}

export interface CatalogData {
  schemaVersion: string;
  rulesVersion: string;
  generatedAt: string;
  factions: Faction[];
  specialRules: SpecialRuleDefinition[];
  units: UnitDefinition[];
}

export interface IndexedCatalog {
  data: CatalogData;
  factionsById: ReadonlyMap<string, Faction>;
  unitsById: ReadonlyMap<string, UnitDefinition>;
  unitsByFactionId: ReadonlyMap<string, UnitDefinition[]>;
  specialRulesById: ReadonlyMap<string, SpecialRuleDefinition>;
}

