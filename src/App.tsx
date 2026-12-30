import { useMemo, useReducer, useState } from 'react';
import rawCatalog from './data/catalog.json';
import { loadCatalog, type CatalogLoadResult } from './data/loadCatalog';
import { computeConfigSignature, runSimulation, validateSimulationInput } from './engine';
import { calculatorReducer, createInitialCalculatorState } from './state/calculatorReducer';
import {
  DEFAULT_ITERATIONS,
  MAX_ITERATIONS,
  MIN_ITERATIONS,
  type SimulationInput,
} from './types/simulation';
import { AppHeader } from './components/Header/AppHeader';
import { UnitPanel } from './components/UnitPanel/UnitPanel';
import { CombatControlsBar } from './components/CombatControls/CombatControlsBar';
import { ResultsPanel } from './components/ResultsPanel/ResultsPanel';
import { StatusBanner } from './components/common/StatusBanner';

export interface AppProps {
  catalogData?: unknown;
}

function validateIterationsRaw(raw: string): { value: number | null; error: string | null } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { value: null, error: 'Introduce un número de iteraciones.' };
  }
  if (!/^\d+$/.test(trimmed)) {
    return { value: null, error: 'Debe ser un número entero positivo.' };
  }
  const parsed = Number.parseInt(trimmed, 10);
  if (parsed < MIN_ITERATIONS || parsed > MAX_ITERATIONS) {
    return {
      value: null,
      error: `Debe estar entre ${MIN_ITERATIONS.toLocaleString('es-ES')} y ${MAX_ITERATIONS.toLocaleString('es-ES')}.`,
    };
  }
  return { value: parsed, error: null };
}

export default function App({ catalogData = rawCatalog }: AppProps) {
  const loadResult: CatalogLoadResult = useMemo(() => loadCatalog(catalogData), [catalogData]);
  const [state, dispatch] = useReducer(calculatorReducer, undefined, createInitialCalculatorState);
  const [iterationsRaw, setIterationsRaw] = useState(String(DEFAULT_ITERATIONS));

  const iterationsCheck = useMemo(() => validateIterationsRaw(iterationsRaw), [iterationsRaw]);

  const simulationInput: SimulationInput | null = useMemo(() => {
    if (
      !loadResult.catalog ||
      !state.attacker.baseUnit ||
      !state.attacker.statsOverride ||
      !state.defender.baseUnit ||
      !state.defender.statsOverride
    ) {
      return null;
    }

    return {
      attacker: {
        stats: state.attacker.statsOverride,
        standCount: state.attacker.standCount,
        unitClass: state.attacker.baseUnit.unitClass,
        rules: state.attacker.rulesOverride,
      },
      defender: {
        stats: state.defender.statsOverride,
        standCount: state.defender.standCount,
        unitClass: state.defender.baseUnit.unitClass,
        rules: state.defender.rulesOverride,
        broken: state.defender.broken,
      },
      combat: {
        ...state.combat,
        iterations: iterationsCheck.value ?? state.combat.iterations,
      },
      specialRulesById: loadResult.catalog.specialRulesById,
    };
  }, [loadResult.catalog, state, iterationsCheck.value]);

  const currentSignature = useMemo(() => {
    if (!simulationInput || iterationsCheck.error) return null;
    return computeConfigSignature(simulationInput);
  }, [simulationInput, iterationsCheck.error]);

  const isStale = Boolean(
    state.lastResult &&
      (iterationsCheck.error !== null ||
        currentSignature === null ||
        state.lastResult.configSignature !== currentSignature)
  );

  const canSimulate = Boolean(simulationInput && !iterationsCheck.error);

  const handleIterationsChange = (raw: string) => {
    setIterationsRaw(raw);
    const parsed = validateIterationsRaw(raw);
    if (parsed.value !== null) {
      dispatch({ type: 'SET_ITERATIONS', iterations: parsed.value });
    }
  };

  const handleSimulate = () => {
    if (!simulationInput || iterationsCheck.error) {
      dispatch({
        type: 'SET_RESULT',
        result: state.lastResult,
        error: iterationsCheck.error ?? 'Selecciona una unidad atacante y una defensora.',
      });
      return;
    }

    const errors = validateSimulationInput(simulationInput);
    if (errors.length > 0) {
      dispatch({ type: 'SET_RESULT', result: state.lastResult, error: errors.join(' ') });
      return;
    }

    try {
      const result = runSimulation(simulationInput);
      dispatch({ type: 'SET_RESULT', result, error: null });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error inesperado al simular.';
      dispatch({ type: 'SET_RESULT', result: state.lastResult, error: message });
    }
  };

  if (!loadResult.catalog) {
    return (
      <div className="app-shell">
        <AppHeader rulesVersion="Conquest TLAoK 2026" factionCount={0} unitCount={0} />
        <StatusBanner tone="error" title="Error al cargar el catálogo JSON" role="alert">
          {loadResult.errors.map((err, idx) => (
            <div key={idx}>{err}</div>
          ))}
        </StatusBanner>
      </div>
    );
  }

  const catalog = loadResult.catalog;
  const attackerUnits = state.attacker.factionId
    ? (catalog.unitsByFactionId.get(state.attacker.factionId) ?? [])
    : [];
  const defenderUnits = state.defender.factionId
    ? (catalog.unitsByFactionId.get(state.defender.factionId) ?? [])
    : [];

  return (
    <div className="app-shell">
      <AppHeader
        rulesVersion={catalog.data.rulesVersion}
        factionCount={catalog.data.factions.length}
        unitCount={catalog.data.units.length}
      />

      <main className="calculator-grid">
        <UnitPanel
          side="attacker"
          unitState={state.attacker}
          factions={catalog.data.factions}
          unitsForFaction={attackerUnits}
          allRules={catalog.data.specialRules}
          specialRulesById={catalog.specialRulesById}
          onSelectFaction={(factionId) =>
            dispatch({ type: 'SELECT_FACTION', side: 'attacker', factionId })
          }
          onSelectUnit={(unit) => dispatch({ type: 'SELECT_UNIT', side: 'attacker', unit })}
          onChangeStandCount={(standCount) =>
            dispatch({ type: 'SET_STAND_COUNT', side: 'attacker', standCount })
          }
          onUpdateStat={(stat, value) =>
            dispatch({ type: 'UPDATE_STAT', side: 'attacker', stat, value })
          }
          onAddRule={(rule) => dispatch({ type: 'ADD_RULE', side: 'attacker', rule })}
          onRemoveRule={(ruleId) => dispatch({ type: 'REMOVE_RULE', side: 'attacker', ruleId })}
          onUpdateRuleParam={(ruleId, params) =>
            dispatch({ type: 'UPDATE_RULE_PARAM', side: 'attacker', ruleId, ...params })
          }
          onResetUnit={() => dispatch({ type: 'RESET_UNIT', side: 'attacker' })}
        />

        <UnitPanel
          side="defender"
          unitState={state.defender}
          factions={catalog.data.factions}
          unitsForFaction={defenderUnits}
          allRules={catalog.data.specialRules}
          specialRulesById={catalog.specialRulesById}
          onSelectFaction={(factionId) =>
            dispatch({ type: 'SELECT_FACTION', side: 'defender', factionId })
          }
          onSelectUnit={(unit) => dispatch({ type: 'SELECT_UNIT', side: 'defender', unit })}
          onChangeStandCount={(standCount) =>
            dispatch({ type: 'SET_STAND_COUNT', side: 'defender', standCount })
          }
          onUpdateStat={(stat, value) =>
            dispatch({ type: 'UPDATE_STAT', side: 'defender', stat, value })
          }
          onAddRule={(rule) => dispatch({ type: 'ADD_RULE', side: 'defender', rule })}
          onRemoveRule={(ruleId) => dispatch({ type: 'REMOVE_RULE', side: 'defender', ruleId })}
          onUpdateRuleParam={(ruleId, params) =>
            dispatch({ type: 'UPDATE_RULE_PARAM', side: 'defender', ruleId, ...params })
          }
          onToggleBroken={(broken) =>
            dispatch({ type: 'SET_BROKEN', side: 'defender', broken })
          }
          onResetUnit={() => dispatch({ type: 'RESET_UNIT', side: 'defender' })}
        />

        <CombatControlsBar
          combat={state.combat}
          attackerStandCount={state.attacker.standCount}
          iterationsRaw={iterationsRaw}
          iterationsError={iterationsCheck.error}
          canSimulate={canSimulate}
          isStale={isStale}
          onChangeAttackType={(attackType) => dispatch({ type: 'SET_ATTACK_TYPE', attackType })}
          onChangeAttackArc={(attackArc) => dispatch({ type: 'SET_ATTACK_ARC', attackArc })}
          onChangeEngagedStands={(engagedStands) =>
            dispatch({ type: 'SET_ENGAGED_STANDS', engagedStands })
          }
          onChangeSupportStands={(supportStands) =>
            dispatch({ type: 'SET_SUPPORT_STANDS', supportStands })
          }
          onChangeClearShotStands={(clearShotStands) =>
            dispatch({ type: 'SET_CLEAR_SHOT_STANDS', clearShotStands })
          }
          onChangeEffectiveRangeStands={(effectiveRangeStands) =>
            dispatch({ type: 'SET_EFFECTIVE_RANGE_STANDS', effectiveRangeStands })
          }
          onChangeCover={(cover) => dispatch({ type: 'SET_COVER', cover })}
          onChangeCharged={(charged) => dispatch({ type: 'SET_CHARGED', charged })}
          onChangeChargePhase={(chargePhase) => dispatch({ type: 'SET_CHARGE_PHASE', chargePhase })}
          onChangeInspired={(inspired) => dispatch({ type: 'SET_INSPIRED', inspired })}
          onChangeAimed={(aimed) => dispatch({ type: 'SET_AIMED', aimed })}
          onChangeIterationsRaw={handleIterationsChange}
          onSimulate={handleSimulate}
        />

        <ResultsPanel
          result={state.lastResult}
          isStale={isStale}
          error={state.simulationError}
          hasBothUnits={Boolean(state.attacker.baseUnit && state.defender.baseUnit)}
        />
      </main>
    </div>
  );
}

