import type { Faction, SpecialRuleDefinition, UnitDefinition, UnitRuleRef, UnitStats } from '../../types/catalog';
import type { ActiveUnitState, UnitSide } from '../../types/simulation';
import { isUnitDirty } from '../../state/calculatorReducer';
import { SpecialRulesEditor } from './SpecialRulesEditor';
import { StatsEditor } from './StatsEditor';
import { UnitSelector } from './UnitSelector';
import './UnitPanel.css';

interface UnitPanelProps {
  side: UnitSide;
  unitState: ActiveUnitState;
  factions: readonly Faction[];
  unitsForFaction: readonly UnitDefinition[];
  allRules: readonly SpecialRuleDefinition[];
  specialRulesById: ReadonlyMap<string, SpecialRuleDefinition>;
  onSelectFaction: (factionId: string | null) => void;
  onSelectUnit: (unit: UnitDefinition | null) => void;
  onChangeStandCount: (standCount: number) => void;
  onUpdateStat: (stat: keyof UnitStats, value: number) => void;
  onAddRule: (rule: UnitRuleRef) => void;
  onRemoveRule: (ruleId: string) => void;
  onUpdateRuleParam: (ruleId: string, params: { value?: number; range?: number }) => void;
  onToggleBroken?: (broken: boolean) => void;
  onResetUnit: () => void;
}

const CLASS_LABELS: Record<UnitDefinition['unitClass'], string> = {
  infantry: 'Infantería',
  cavalry: 'Caballería',
  brute: 'Bruto',
  monster: 'Monstruo',
  chariot: 'Carro',
};

export function UnitPanel({
  side,
  unitState,
  factions,
  unitsForFaction,
  allRules,
  specialRulesById,
  onSelectFaction,
  onSelectUnit,
  onChangeStandCount,
  onUpdateStat,
  onAddRule,
  onRemoveRule,
  onUpdateRuleParam,
  onToggleBroken,
  onResetUnit,
}: UnitPanelProps) {
  const isAttacker = side === 'attacker';
  const dirty = isUnitDirty(unitState) || unitState.broken;
  const factionName = unitState.factionId
    ? factions.find((f) => f.id === unitState.factionId)?.name
    : undefined;

  return (
    <article
      className={`panel-card unit-panel ${
        isAttacker ? 'unit-panel--attacker area-attacker' : 'unit-panel--defender area-defender'
      }`}
      aria-label={isAttacker ? 'Panel de unidad atacante' : 'Panel de unidad defensora'}
    >
      <div className="unit-panel__header">
        <div className="unit-panel__title-wrap">
          <h2 className="unit-panel__title">
            <span className={`badge ${isAttacker ? 'badge--attacker' : 'badge--defender'}`}>
              {isAttacker ? 'Atacante' : 'Defensor'}
            </span>
            <span>{unitState.baseUnit ? unitState.baseUnit.name : 'Sin seleccionar'}</span>
          </h2>
          {unitState.baseUnit && (
            <div className="unit-panel__meta">
              {factionName && <span>{factionName}</span>}
              <span>· {CLASS_LABELS[unitState.baseUnit.unitClass]}</span>
              <span>· {unitState.baseUnit.modelsPerStand} min./stand</span>
              <span>
                · Tamaño base: {unitState.baseUnit.size.default} stands
              </span>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          {!isAttacker && unitState.baseUnit && onToggleBroken && (
            <label className="unit-panel__broken-toggle">
              <input
                type="checkbox"
                checked={unitState.broken}
                onChange={(e) => onToggleBroken(e.target.checked)}
              />
              <span>Broken (sin bonos a Resolve)</span>
            </label>
          )}
          {dirty && <span className="badge badge--warning">Modificada</span>}
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            disabled={!unitState.baseUnit || !dirty}
            onClick={onResetUnit}
          >
            Restaurar original
          </button>
        </div>
      </div>

      <UnitSelector
        side={side}
        factions={factions}
        unitsForFaction={unitsForFaction}
        factionId={unitState.factionId}
        unitId={unitState.unitId}
        standCount={unitState.standCount}
        hasSelectedUnit={Boolean(unitState.baseUnit)}
        onSelectFaction={onSelectFaction}
        onSelectUnit={onSelectUnit}
        onChangeStandCount={onChangeStandCount}
      />

      {unitState.baseUnit && unitState.statsOverride ? (
        <>
          <StatsEditor
            side={side}
            baseStats={unitState.baseUnit.stats}
            currentStats={unitState.statsOverride}
            onUpdateStat={onUpdateStat}
          />
          <SpecialRulesEditor
            side={side}
            activeRules={unitState.rulesOverride}
            allRules={allRules}
            specialRulesById={specialRulesById}
            onAddRule={onAddRule}
            onRemoveRule={onRemoveRule}
            onUpdateRuleParam={onUpdateRuleParam}
          />
        </>
      ) : (
        <div className="unit-panel__placeholder">
          Selecciona un ejército y una unidad para visualizar y editar sus estadísticas y reglas
          especiales.
        </div>
      )}
    </article>
  );
}

