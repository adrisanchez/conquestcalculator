import type { MoraleBehavior, SimulationResult } from '../../types/simulation';
import { StatusBanner } from '../common/StatusBanner';
import './ResultsPanel.css';

interface ResultsPanelProps {
  result: SimulationResult | null;
  isStale: boolean;
  error: string | null;
  hasBothUnits: boolean;
}

function fmt(value: number): string {
  return value.toFixed(2);
}

const MORALE_LABELS: Record<MoraleBehavior, string> = {
  normal: 'Normal',
  reroll_success: 'Flanco (re-roll éxitos)',
  auto_fail: 'Retaguardia (fallo auto)',
  none: 'Sin moral (Volley)',
};

export function ResultsPanel({ result, isStale, error, hasBothUnits }: ResultsPanelProps) {
  return (
    <section
      className={`panel-card results-panel area-results ${isStale ? 'results-panel--stale' : ''}`}
      aria-label="Resultados de la simulación"
      aria-live="polite"
    >
      <div className="results-panel__header">
        <h2 className="results-panel__title">
          <span>Resultado de la simulación</span>
          {result && !isStale && <span className="badge badge--success">Actualizado</span>}
          {result && isStale && <span className="badge badge--warning">Desactualizado</span>}
        </h2>
        {result && (
          <span className="results-panel__meta">
            {result.iterations.toLocaleString('es-ES')} iteraciones · {result.executionMs.toFixed(1)}{' '}
            ms
          </span>
        )}
      </div>

      {error && (
        <StatusBanner tone="error" title="No se pudo ejecutar la simulación" role="alert">
          {error}
        </StatusBanner>
      )}

      {isStale && result && (
        <StatusBanner tone="warning" title="Resultados desactualizados">
          Has modificado unidades, estadísticas, reglas o condiciones de combate desde la última
          ejecución. Pulsa <strong>Simular combate</strong> para actualizar las medias.
        </StatusBanner>
      )}

      {!result ? (
        <div className="results-empty">
          {hasBothUnits
            ? 'Pulsa «Simular combate» para ejecutar las iteraciones y calcular los promedios esperados.'
            : 'Selecciona una unidad atacante y una unidad defensora para habilitar la simulación.'}
        </div>
      ) : (
        <div className={isStale ? 'results-panel__stale-content' : 'animate-in'} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* 4 KPIs principales */}
          <div className="kpi-grid">
            <div className="kpi-card">
              <span className="kpi-card__label">Ataques con éxito medios</span>
              <span className="kpi-card__value">{fmt(result.avgHits)}</span>
              <span className="kpi-card__sub">Impactos totales / iteración</span>
            </div>

            <div className="kpi-card">
              <span className="kpi-card__label">Heridas por ataques medias</span>
              <span className="kpi-card__value">{fmt(result.avgAttackWounds)}</span>
              <span className="kpi-card__sub">Salvaciones fallidas</span>
            </div>

            <div className="kpi-card">
              <span className="kpi-card__label">Heridas por moral medias</span>
              <span className="kpi-card__value">{fmt(result.avgMoraleWounds)}</span>
              <span className="kpi-card__sub">Tests de Resolve fallidos</span>
            </div>

            <div className="kpi-card kpi-card--highlight">
              <span className="kpi-card__label">Heridas totales medias</span>
              <span className="kpi-card__value">{fmt(result.avgTotalWounds)}</span>
              <span className="kpi-card__sub">Ataques + moral</span>
            </div>
          </div>

          {/* Desglose Impact vs Clash */}
          {result.impactBreakdown && result.clashBreakdown && (
            <div className="sub-box">
              <h3 className="sub-box__title">Desglose de carga (Impact vs. Clash)</h3>
              <div className="breakdown-wrap">
                <table className="breakdown-table">
                  <thead>
                    <tr>
                      <th>Fase</th>
                      <th>Dados</th>
                      <th>Impactos</th>
                      <th>Heridas ataque</th>
                      <th>Heridas moral</th>
                      <th>Total heridas</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Impact</td>
                      <td>{fmt(result.impactBreakdown.avgDiceRolled)}</td>
                      <td>{fmt(result.impactBreakdown.avgHits)}</td>
                      <td>{fmt(result.impactBreakdown.avgAttackWounds)}</td>
                      <td>{fmt(result.impactBreakdown.avgMoraleWounds)}</td>
                      <td>{fmt(result.impactBreakdown.avgTotalWounds)}</td>
                    </tr>
                    <tr>
                      <td>Clash</td>
                      <td>{fmt(result.clashBreakdown.avgDiceRolled)}</td>
                      <td>{fmt(result.clashBreakdown.avgHits)}</td>
                      <td>{fmt(result.clashBreakdown.avgAttackWounds)}</td>
                      <td>{fmt(result.clashBreakdown.avgMoraleWounds)}</td>
                      <td>{fmt(result.clashBreakdown.avgTotalWounds)}</td>
                    </tr>
                    <tr>
                      <td>Total combinado</td>
                      <td>
                        {fmt(
                          result.impactBreakdown.avgDiceRolled +
                            result.clashBreakdown.avgDiceRolled
                        )}
                      </td>
                      <td>{fmt(result.avgHits)}</td>
                      <td>{fmt(result.avgAttackWounds)}</td>
                      <td>{fmt(result.avgMoraleWounds)}</td>
                      <td>{fmt(result.avgTotalWounds)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Bajas + Valores efectivos */}
          <div className="results-secondary">
            <div className="sub-box">
              <h3 className="sub-box__title">Impacto estimado en el defensor</h3>
              <div className="attrition-stats">
                <div className="attrition-item">
                  <span className="attrition-item__label">Stands eliminados medios</span>
                  <span className="attrition-item__value">{fmt(result.avgStandsDestroyed)}</span>
                </div>
                <div className="attrition-item">
                  <span className="attrition-item__label">Prob. de aniquilación</span>
                  <span className="attrition-item__value">{fmt(result.wipeoutProbability)}%</span>
                </div>
              </div>
            </div>

            <div className="sub-box">
              <h3 className="sub-box__title">Valores efectivos aplicados</h3>
              <div className="effective-chips">
                <span className="badge badge--attacker tabular-nums">
                  {result.effectiveStats.attackSkillLabel}:{' '}
                  {result.effectiveStats.effectiveAttackSkill}
                  {result.effectiveStats.rerollsSixesOnHit ? ' (re-roll 6s)' : ''}
                </span>
                {result.effectiveStats.impactSkill !== undefined && (
                  <span className="badge badge--gold tabular-nums">
                    Impact Clash: {result.effectiveStats.impactSkill}
                    {result.effectiveStats.impactDefense !== undefined
                      ? ` · Def vs Impact: ${result.effectiveStats.impactDefense}`
                      : ''}
                  </span>
                )}
                <span className="badge badge--defender tabular-nums">
                  Def: {result.effectiveStats.effectiveDefense} · Eva:{' '}
                  {result.effectiveStats.effectiveEvasion} ({result.effectiveStats.saveUsed})
                </span>
                <span className="badge badge--muted tabular-nums">
                  Resolve: {result.effectiveStats.effectiveResolve} · Moral:{' '}
                  {MORALE_LABELS[result.effectiveStats.moraleBehavior]}
                </span>
              </div>
              {result.effectiveStats.appliedNotes.length > 0 && (
                <div className="effective-notes">
                  {result.effectiveStats.appliedNotes.map((note, idx) => (
                    <span key={`${note}-${idx}`}>• {note}</span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

