import { useMemo, useState } from 'react';
import type { SpecialRuleDefinition, UnitRuleRef } from '../../types/catalog';
import type { UnitSide } from '../../types/simulation';

interface SpecialRulesEditorProps {
  side: UnitSide;
  activeRules: readonly UnitRuleRef[];
  allRules: readonly SpecialRuleDefinition[];
  specialRulesById: ReadonlyMap<string, SpecialRuleDefinition>;
  onAddRule: (rule: UnitRuleRef) => void;
  onRemoveRule: (ruleId: string) => void;
  onUpdateRuleParam: (ruleId: string, params: { value?: number; range?: number }) => void;
}

export function SpecialRulesEditor({
  side,
  activeRules,
  allRules,
  specialRulesById,
  onAddRule,
  onRemoveRule,
  onUpdateRuleParam,
}: SpecialRulesEditorProps) {
  const prefix = side === 'attacker' ? 'attacker' : 'defender';
  const [search, setSearch] = useState('');
  const [selectedRuleId, setSelectedRuleId] = useState('');
  const [paramValue, setParamValue] = useState(1);
  const [paramRange, setParamRange] = useState(12);

  const activeIds = useMemo(() => new Set(activeRules.map((r) => r.ruleId)), [activeRules]);

  const availableRules = useMemo(() => {
    const query = search.trim().toLowerCase();
    return allRules
      .filter((r) => !activeIds.has(r.id))
      .filter(
        (r) =>
          !query ||
          r.name.toLowerCase().includes(query) ||
          (r.labelEs?.toLowerCase().includes(query) ?? false) ||
          r.description.toLowerCase().includes(query)
      )
      .sort((a, b) => {
        if (a.scope !== b.scope) return a.scope === 'universal' ? -1 : 1;
        return a.name.localeCompare(b.name, 'en');
      });
  }, [allRules, activeIds, search]);

  const chosenDef = selectedRuleId ? specialRulesById.get(selectedRuleId) : undefined;

  const handleAdd = () => {
    if (!chosenDef) return;
    const ruleRef: UnitRuleRef = { ruleId: chosenDef.id };
    if (chosenDef.parameterized) {
      ruleRef.value = Math.max(0, Math.min(20, Math.round(paramValue || 1)));
    }
    if (chosenDef.hasRange) {
      ruleRef.range = Math.max(1, Math.min(60, Math.round(paramRange || 12)));
    }
    onAddRule(ruleRef);
    setSelectedRuleId('');
    setSearch('');
    setParamValue(1);
    setParamRange(12);
  };

  return (
    <section className="unit-panel__section" aria-label={`Reglas especiales de ${side}`}>
      <div className="unit-panel__section-head">
        <h3 className="unit-panel__section-title">Reglas especiales ({activeRules.length})</h3>
        <span className="unit-panel__section-note">Cambios temporales sin persistencia</span>
      </div>

      {activeRules.length === 0 ? (
        <p className="rules-empty">Sin reglas especiales activas.</p>
      ) : (
        <div className="rules-list">
          {activeRules.map((ref) => {
            const def = specialRulesById.get(ref.ruleId);
            const name = def?.name ?? ref.ruleId;
            const affectsCombat = def?.affectsCombat ?? false;
            const isPartial = def?.classification === 'partial-manual';

            return (
              <div
                key={ref.ruleId}
                className={`rule-chip ${!affectsCombat ? 'rule-chip--non-combat' : ''}`}
              >
                <div className="rule-chip__info">
                  <div className="rule-chip__title-row">
                    <span className="rule-chip__name">
                      {name}
                      {def?.parameterized && ref.value !== undefined ? ` (${ref.value})` : ''}
                      {def?.hasRange && ref.range !== undefined ? ` ${ref.range}"` : ''}
                    </span>
                    {!affectsCombat && (
                      <span className="badge badge--muted">
                        {isPartial ? 'Condicional / manual' : 'Informativa'}
                      </span>
                    )}
                    {def?.scope === 'faction' && (
                      <span className="badge badge--gold">Facción</span>
                    )}
                  </div>
                  {def?.description && <span className="rule-chip__desc">{def.description}</span>}
                </div>

                <div className="rule-chip__controls">
                  {def?.parameterized && (
                    <label className="rule-param">
                      <span>X:</span>
                      <input
                        type="number"
                        className="rule-param__input"
                        aria-label={`Valor de ${name}`}
                        min={0}
                        max={20}
                        value={ref.value ?? 1}
                        onChange={(e) => {
                          const parsed = Number.parseInt(e.target.value, 10);
                          onUpdateRuleParam(ref.ruleId, {
                            value: Number.isNaN(parsed) ? 0 : parsed,
                          });
                        }}
                      />
                    </label>
                  )}
                  {def?.hasRange && (
                    <label className="rule-param">
                      <span>&quot;:</span>
                      <input
                        type="number"
                        className="rule-param__input"
                        aria-label={`Alcance de ${name}`}
                        min={1}
                        max={60}
                        value={ref.range ?? 12}
                        onChange={(e) => {
                          const parsed = Number.parseInt(e.target.value, 10);
                          onUpdateRuleParam(ref.ruleId, {
                            range: Number.isNaN(parsed) ? 1 : parsed,
                          });
                        }}
                      />
                    </label>
                  )}
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    aria-label={`Quitar regla ${name}`}
                    onClick={() => onRemoveRule(ref.ruleId)}
                  >
                    Quitar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="rule-add-bar">
        <div>
          <label className="field-label" htmlFor={`${prefix}-rule-search`}>
            Buscar regla
          </label>
          <input
            id={`${prefix}-rule-search`}
            type="search"
            className="field-input"
            placeholder="Cleave, Flurry, Shield..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div>
          <label className="field-label" htmlFor={`${prefix}-rule-select`}>
            Añadir regla especial
          </label>
          <select
            id={`${prefix}-rule-select`}
            className="field-select"
            value={selectedRuleId}
            onChange={(e) => setSelectedRuleId(e.target.value)}
          >
            <option value="">— Elegir regla ({availableRules.length}) —</option>
            {availableRules.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
                {r.parameterized ? ' (X)' : ''}
                {!r.affectsCombat ? ' [info]' : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="rule-add-params">
          {chosenDef?.parameterized && (
            <label className="rule-param">
              <span>X:</span>
              <input
                type="number"
                className="rule-param__input"
                aria-label="Valor inicial X"
                min={0}
                max={20}
                value={paramValue}
                onChange={(e) => setParamValue(Number.parseInt(e.target.value, 10) || 0)}
              />
            </label>
          )}
          {chosenDef?.hasRange && (
            <label className="rule-param">
              <span>&quot;:</span>
              <input
                type="number"
                className="rule-param__input"
                aria-label="Alcance inicial en pulgadas"
                min={1}
                max={60}
                value={paramRange}
                onChange={(e) => setParamRange(Number.parseInt(e.target.value, 10) || 1)}
              />
            </label>
          )}
          <button
            type="button"
            className="btn btn--sm"
            disabled={!chosenDef}
            onClick={handleAdd}
          >
            + Añadir
          </button>
        </div>
      </div>
    </section>
  );
}

