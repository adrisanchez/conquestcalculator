import type { Faction, UnitDefinition } from '../../types/catalog';
import type { UnitSide } from '../../types/simulation';
import { NumberStepper } from '../common/NumberStepper';

interface UnitSelectorProps {
  side: UnitSide;
  factions: readonly Faction[];
  unitsForFaction: readonly UnitDefinition[];
  factionId: string | null;
  unitId: string | null;
  standCount: number;
  hasSelectedUnit: boolean;
  onSelectFaction: (factionId: string | null) => void;
  onSelectUnit: (unit: UnitDefinition | null) => void;
  onChangeStandCount: (standCount: number) => void;
}

export function UnitSelector({
  side,
  factions,
  unitsForFaction,
  factionId,
  unitId,
  standCount,
  hasSelectedUnit,
  onSelectFaction,
  onSelectUnit,
  onChangeStandCount,
}: UnitSelectorProps) {
  const prefix = side === 'attacker' ? 'attacker' : 'defender';
  const minStands = side === 'defender' ? 1 : 0;

  return (
    <div className="unit-selector__grid">
      <div>
        <label className="field-label" htmlFor={`${prefix}-faction`}>
          Ejército
        </label>
        <select
          id={`${prefix}-faction`}
          className="field-select"
          value={factionId ?? ''}
          onChange={(e) => onSelectFaction(e.target.value || null)}
        >
          <option value="">— Seleccionar ejército —</option>
          {factions.map((faction) => (
            <option key={faction.id} value={faction.id}>
              {faction.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="field-label" htmlFor={`${prefix}-unit`}>
          Unidad
        </label>
        <select
          id={`${prefix}-unit`}
          className="field-select"
          value={unitId ?? ''}
          disabled={!factionId || unitsForFaction.length === 0}
          onChange={(e) => {
            const nextId = e.target.value;
            const found = unitsForFaction.find((u) => u.id === nextId) ?? null;
            onSelectUnit(found);
          }}
        >
          <option value="">
            {!factionId
              ? '— Elige primero un ejército —'
              : unitsForFaction.length === 0
                ? '— Sin unidades disponibles —'
                : '— Seleccionar unidad —'}
          </option>
          {unitsForFaction.map((unit) => (
            <option key={unit.id} value={unit.id}>
              {unit.name}
            </option>
          ))}
        </select>
        {factionId && unitsForFaction.length === 0 && (
          <p className="unit-selector__empty" role="status">
            Este ejército no tiene unidades registradas en el catálogo.
          </p>
        )}
      </div>

      <div>
        <label className="field-label" htmlFor={`${prefix}-stands`}>
          Stands
        </label>
        <NumberStepper
          id={`${prefix}-stands`}
          label={`tamaño en stands (${side === 'attacker' ? 'atacante' : 'defensor'})`}
          value={standCount}
          min={minStands}
          max={50}
          disabled={!hasSelectedUnit}
          onChange={onChangeStandCount}
        />
      </div>
    </div>
  );
}

