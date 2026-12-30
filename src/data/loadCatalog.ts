import type {
  CatalogData,
  Faction,
  IndexedCatalog,
  SpecialRuleDefinition,
  UnitDefinition,
} from '../types/catalog';

export interface CatalogLoadResult {
  catalog: IndexedCatalog | null;
  errors: string[];
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isIntegerInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}

/**
 * Valida la estructura e integridad referencial del catálogo JSON en tiempo de ejecución.
 */
export function validateCatalogData(raw: unknown): { data: CatalogData | null; errors: string[] } {
  const errors: string[] = [];

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      data: null,
      errors: ['El archivo de catálogo JSON no es un objeto válido.'],
    };
  }

  const candidate = raw as Partial<CatalogData>;

  if (!isNonEmptyString(candidate.schemaVersion)) {
    errors.push('Falta el campo obligatorio "schemaVersion" en el catálogo JSON.');
  }
  if (!isNonEmptyString(candidate.rulesVersion)) {
    errors.push('Falta el campo obligatorio "rulesVersion" en el catálogo JSON.');
  }
  if (!isNonEmptyString(candidate.generatedAt)) {
    errors.push('Falta el campo obligatorio "generatedAt" en el catálogo JSON.');
  }

  if (!Array.isArray(candidate.factions) || candidate.factions.length === 0) {
    errors.push('El catálogo JSON no contiene facciones válidas.');
  }
  if (!Array.isArray(candidate.specialRules) || candidate.specialRules.length === 0) {
    errors.push('El catálogo JSON no contiene reglas especiales válidas.');
  }
  if (!Array.isArray(candidate.units) || candidate.units.length === 0) {
    errors.push('El catálogo JSON no contiene unidades válidas.');
  }

  if (errors.length > 0) {
    return { data: null, errors };
  }

  const data = candidate as CatalogData;
  const factionIds = new Set<string>();
  const ruleIds = new Set<string>();
  const unitIds = new Set<string>();

  for (const faction of data.factions) {
    if (!faction || !isNonEmptyString(faction.id) || !isNonEmptyString(faction.name)) {
      errors.push('Se encontró una facción inválida (sin id o nombre).');
      continue;
    }
    if (factionIds.has(faction.id)) {
      errors.push(`ID de facción duplicado: "${faction.id}".`);
    }
    factionIds.add(faction.id);
  }

  for (const rule of data.specialRules) {
    if (!rule || !isNonEmptyString(rule.id) || !isNonEmptyString(rule.name)) {
      errors.push('Se encontró una regla especial inválida (sin id o nombre).');
      continue;
    }
    if (ruleIds.has(rule.id)) {
      errors.push(`ID de regla especial duplicado: "${rule.id}".`);
    }
    ruleIds.add(rule.id);
  }

  for (const unit of data.units) {
    if (!unit || !isNonEmptyString(unit.id) || !isNonEmptyString(unit.name)) {
      errors.push('Se encontró una unidad inválida (sin id o nombre).');
      continue;
    }
    if (unitIds.has(unit.id)) {
      errors.push(`ID de unidad duplicado: "${unit.id}".`);
    }
    unitIds.add(unit.id);

    if (!factionIds.has(unit.factionId)) {
      errors.push(`La unidad "${unit.id}" referencia una facción inexistente: "${unit.factionId}".`);
    }

    const stats = unit.stats;
    if (
      !stats ||
      !isIntegerInRange(stats.march, 0, 20) ||
      !isIntegerInRange(stats.volley, 0, 6) ||
      !isIntegerInRange(stats.clash, 0, 6) ||
      !isIntegerInRange(stats.attacks, 0, 40) ||
      !isIntegerInRange(stats.wounds, 1, 60) ||
      !isIntegerInRange(stats.resolve, 0, 6) ||
      !isIntegerInRange(stats.defense, 0, 6) ||
      !isIntegerInRange(stats.evasion, 0, 6)
    ) {
      errors.push(`La unidad "${unit.id}" tiene estadísticas fuera de rango o incompletas.`);
    }

    if (!unit.size || !isIntegerInRange(unit.size.min, 1, 50) || !isIntegerInRange(unit.size.default, 1, 50)) {
      errors.push(`La unidad "${unit.id}" tiene un tamaño de unidad inválido.`);
    }

    if (Array.isArray(unit.specialRules)) {
      for (const ref of unit.specialRules) {
        if (!ref || !ruleIds.has(ref.ruleId)) {
          errors.push(`La unidad "${unit.id}" referencia una regla inexistente: "${ref?.ruleId ?? ''}".`);
        }
      }
    } else {
      errors.push(`La unidad "${unit.id}" no tiene un array válido de "specialRules".`);
    }
  }

  if (errors.length > 0) {
    return { data: null, errors };
  }

  return { data, errors: [] };
}

/**
 * Indexa un catálogo validado en Maps para búsquedas O(1) en la UI y en el motor.
 */
export function indexCatalog(data: CatalogData): IndexedCatalog {
  const factionsById = new Map<string, Faction>();
  const unitsById = new Map<string, UnitDefinition>();
  const unitsByFactionId = new Map<string, UnitDefinition[]>();
  const specialRulesById = new Map<string, SpecialRuleDefinition>();

  for (const faction of data.factions) {
    factionsById.set(faction.id, faction);
    unitsByFactionId.set(faction.id, []);
  }

  for (const rule of data.specialRules) {
    specialRulesById.set(rule.id, rule);
  }

  for (const unit of data.units) {
    unitsById.set(unit.id, unit);
    const list = unitsByFactionId.get(unit.factionId);
    if (list) {
      list.push(unit);
    } else {
      unitsByFactionId.set(unit.factionId, [unit]);
    }
  }

  for (const list of unitsByFactionId.values()) {
    list.sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }

  return {
    data,
    factionsById,
    unitsById,
    unitsByFactionId,
    specialRulesById,
  };
}

/**
 * Valida e indexa un catálogo JSON sin lanzar excepciones hacia la interfaz.
 */
export function loadCatalog(raw: unknown): CatalogLoadResult {
  const { data, errors } = validateCatalogData(raw);
  if (!data) {
    return { catalog: null, errors };
  }
  return { catalog: indexCatalog(data), errors: [] };
}

