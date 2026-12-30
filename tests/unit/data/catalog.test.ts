import { describe, expect, it } from 'vitest';
import catalogJson from '../../../src/data/catalog.json';
import { loadCatalog } from '../../../src/data/loadCatalog';

describe('catalog.json & loadCatalog', () => {
  it('valida el catálogo oficial generado con las 11 facciones de Conquest 2026', () => {
    const result = loadCatalog(catalogJson);
    expect(result.errors).toEqual([]);
    expect(result.catalog).not.toBeNull();

    const catalog = result.catalog!;
    expect(catalog.data.factions).toHaveLength(11);
    expect(catalog.data.units.length).toBeGreaterThan(50);
    expect(catalog.data.specialRules.length).toBeGreaterThan(30);

    for (const faction of catalog.data.factions) {
      const factionUnits = catalog.unitsByFactionId.get(faction.id) ?? [];
      expect(factionUnits.length, `Facción ${faction.name} debe tener unidades`).toBeGreaterThan(0);
    }
  });

  it('rechaza limpiamente JSON vacío, null o malformado (FR-022)', () => {
    expect(loadCatalog(null).catalog).toBeNull();
    expect(loadCatalog(null).errors.length).toBeGreaterThan(0);
    expect(loadCatalog({}).catalog).toBeNull();
    expect(loadCatalog({ factions: [], specialRules: [], units: [] }).catalog).toBeNull();
    expect(
      loadCatalog({
        schemaVersion: '1.0.0',
        rulesVersion: 'test',
        generatedAt: '2026-12-22',
        factions: [{ id: 'f1', name: 'F1', sourcePdf: 'a.pdf' }],
        specialRules: [{ id: 'r1', name: 'R1', scope: 'universal', category: 'general', parameterized: false, affectsCombat: false, description: 'desc' }],
        units: [
          {
            id: 'u1',
            factionId: 'missing-faction',
            name: 'U1',
            unitClass: 'infantry',
            category: 'regiment',
            modelsPerStand: 4,
            size: { min: 3, default: 3 },
            stats: { march: 5, volley: 0, clash: 2, attacks: 4, wounds: 4, resolve: 2, defense: 2, evasion: 1 },
            specialRules: [{ ruleId: 'missing-rule' }],
          },
        ],
      }).errors.length
    ).toBeGreaterThanOrEqual(2);
  });
});
