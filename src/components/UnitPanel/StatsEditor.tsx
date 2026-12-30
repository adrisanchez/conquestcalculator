import type { UnitStats } from '../../types/catalog';
import type { UnitSide } from '../../types/simulation';

interface StatsEditorProps {
  side: UnitSide;
  baseStats: UnitStats;
  currentStats: UnitStats;
  onUpdateStat: (stat: keyof UnitStats, value: number) => void;
}

const STAT_META: ReadonlyArray<{
  key: keyof UnitStats;
  short: string;
  label: string;
  min: number;
  max: number;
}> = [
  { key: 'march', short: 'M', label: 'March', min: 0, max: 20 },
  { key: 'volley', short: 'V', label: 'Volley', min: 0, max: 6 },
  { key: 'clash', short: 'C', label: 'Clash', min: 0, max: 6 },
  { key: 'attacks', short: 'A', label: 'Attacks', min: 0, max: 40 },
  { key: 'wounds', short: 'W', label: 'Wounds', min: 1, max: 60 },
  { key: 'resolve', short: 'R', label: 'Resolve', min: 0, max: 6 },
  { key: 'defense', short: 'D', label: 'Defense', min: 0, max: 6 },
  { key: 'evasion', short: 'E', label: 'Evasion', min: 0, max: 6 },
];

export function StatsEditor({ side, baseStats, currentStats, onUpdateStat }: StatsEditorProps) {
  const prefix = side === 'attacker' ? 'attacker' : 'defender';

  return (
    <section className="unit-panel__section" aria-label={`Estadísticas de ${side}`}>
      <div className="unit-panel__section-head">
        <h3 className="unit-panel__section-title">Estadísticas (edición temporal)</h3>
        <span className="unit-panel__section-note">
          Impact Attacks se ajustan como <strong>Impact (X)</strong> en Reglas especiales
        </span>
      </div>

      <div className="stats-grid">
        {STAT_META.map((meta) => {
          const val = currentStats[meta.key];
          const baseVal = baseStats[meta.key];
          const modified = val !== baseVal;
          return (
            <div
              key={meta.key}
              className={`stat-cell ${modified ? 'stat-cell--modified' : ''}`}
            >
              <label className="stat-cell__label" htmlFor={`${prefix}-stat-${meta.key}`}>
                <span title={meta.label}>{meta.short}</span>
                {modified && (
                  <span className="stat-cell__dot" title={`Original: ${baseVal}`} />
                )}
              </label>
              <input
                id={`${prefix}-stat-${meta.key}`}
                type="number"
                className="stat-cell__input"
                aria-label={`${meta.label} (${side === 'attacker' ? 'atacante' : 'defensor'})`}
                value={val}
                min={meta.min}
                max={meta.max}
                onChange={(e) => {
                  const parsed = Number.parseInt(e.target.value, 10);
                  onUpdateStat(meta.key, Number.isNaN(parsed) ? meta.min : parsed);
                }}
              />
              <span className="stat-cell__base" title="Valor original en JSON">
                base: {baseVal === 0 && (meta.key === 'volley' || meta.key === 'evasion' || meta.key === 'defense') ? '—' : baseVal}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

