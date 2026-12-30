import {
  MAX_ITERATIONS,
  MIN_ITERATIONS,
  type AttackArc,
  type AttackType,
  type ChargePhaseMode,
  type CombatConfig,
} from '../../types/simulation';
import { NumberStepper } from '../common/NumberStepper';
import './CombatControlsBar.css';

interface CombatControlsBarProps {
  combat: CombatConfig;
  attackerStandCount: number;
  iterationsRaw: string;
  iterationsError: string | null;
  canSimulate: boolean;
  isStale: boolean;
  onChangeAttackType: (type: AttackType) => void;
  onChangeAttackArc: (arc: AttackArc) => void;
  onChangeEngagedStands: (n: number) => void;
  onChangeSupportStands: (n: number) => void;
  onChangeClearShotStands: (n: number) => void;
  onChangeEffectiveRangeStands: (n: number) => void;
  onChangeCover: (v: boolean) => void;
  onChangeCharged: (v: boolean) => void;
  onChangeChargePhase: (phase: ChargePhaseMode) => void;
  onChangeInspired: (v: boolean) => void;
  onChangeAimed: (v: boolean) => void;
  onChangeIterationsRaw: (raw: string) => void;
  onSimulate: () => void;
}

export function CombatControlsBar({
  combat,
  attackerStandCount,
  iterationsRaw,
  iterationsError,
  canSimulate,
  isStale,
  onChangeAttackType,
  onChangeAttackArc,
  onChangeEngagedStands,
  onChangeSupportStands,
  onChangeClearShotStands,
  onChangeEffectiveRangeStands,
  onChangeCover,
  onChangeCharged,
  onChangeChargePhase,
  onChangeInspired,
  onChangeAimed,
  onChangeIterationsRaw,
  onSimulate,
}: CombatControlsBarProps) {
  const isMelee = combat.attackType === 'melee';
  const maxSupport = Math.max(0, attackerStandCount - combat.engagedStands);

  return (
    <section
      className="panel-card combat-controls area-controls"
      aria-label="Condiciones de combate y simulación"
    >
      <div className="combat-controls__row combat-controls__row--main">
        {/* Tipo de ataque */}
        <div className="combat-controls__group">
          <span className="field-label">Tipo de ataque</span>
          <div className="segmented" role="group" aria-label="Tipo de ataque">
            <button
              type="button"
              className={`segmented__btn ${isMelee ? 'segmented__btn--active' : ''}`}
              aria-pressed={isMelee}
              onClick={() => onChangeAttackType('melee')}
            >
              Cuerpo a cuerpo
            </button>
            <button
              type="button"
              className={`segmented__btn ${!isMelee ? 'segmented__btn--active' : ''}`}
              aria-pressed={!isMelee}
              onClick={() => onChangeAttackType('ranged')}
            >
              A distancia
            </button>
          </div>
          <span className="helper-note">
            {isMelee
              ? 'Usa Clash, Attacks, Support e Impact (al cargar).'
              : 'Usa Volley y Barrage (sin tiradas de moral según p. 41).'}
          </span>
        </div>

        {/* Arco de ataque */}
        <div className="combat-controls__group">
          <span className="field-label">Arco de ataque</span>
          <div className="segmented" role="group" aria-label="Arco de ataque">
            <button
              type="button"
              className={`segmented__btn ${combat.attackArc === 'front' ? 'segmented__btn--active' : ''}`}
              aria-pressed={combat.attackArc === 'front'}
              onClick={() => onChangeAttackArc('front')}
            >
              Frente
            </button>
            <button
              type="button"
              className={`segmented__btn ${combat.attackArc === 'flank' ? 'segmented__btn--active' : ''}`}
              aria-pressed={combat.attackArc === 'flank'}
              onClick={() => onChangeAttackArc('flank')}
            >
              Flanco
            </button>
            <button
              type="button"
              className={`segmented__btn ${combat.attackArc === 'rear' ? 'segmented__btn--active' : ''}`}
              aria-pressed={combat.attackArc === 'rear'}
              onClick={() => onChangeAttackArc('rear')}
            >
              Retaguardia
            </button>
          </div>
          <span className="helper-note">
            {isMelee
              ? 'Flanco: re-roll éxitos moral · Retaguardia: fallo auto moral.'
              : 'En distancia solo afecta a Shield, Phalanx y Opportunists.'}
          </span>
        </div>

        {/* Stands participantes */}
        <div className="combat-controls__group">
          {isMelee ? (
            <>
              <div className="stands-pair">
                <div>
                  <label className="field-label" htmlFor="engaged-stands">
                    En contacto
                  </label>
                  <NumberStepper
                    id="engaged-stands"
                    label="stands en contacto"
                    value={combat.engagedStands}
                    min={0}
                    max={Math.max(0, attackerStandCount)}
                    onChange={onChangeEngagedStands}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="support-stands">
                    Soporte
                  </label>
                  <NumberStepper
                    id="support-stands"
                    label="stands de soporte"
                    value={combat.supportStands}
                    min={0}
                    max={maxSupport}
                    onChange={onChangeSupportStands}
                  />
                </div>
              </div>
              <span className="helper-note">
                Máx. atacante: {attackerStandCount} stands (en Impact participan todos).
              </span>
            </>
          ) : (
            <>
              <div className="stands-pair">
                <div>
                  <label className="field-label" htmlFor="clear-shot-stands">
                    Con línea clara
                  </label>
                  <NumberStepper
                    id="clear-shot-stands"
                    label="stands con línea de visión clara"
                    value={combat.clearShotStands}
                    min={0}
                    max={Math.max(0, attackerStandCount)}
                    onChange={onChangeClearShotStands}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="effective-range-stands">
                    Rango efectivo
                  </label>
                  <NumberStepper
                    id="effective-range-stands"
                    label="stands en rango efectivo"
                    value={combat.effectiveRangeStands}
                    min={0}
                    max={combat.clearShotStands}
                    onChange={onChangeEffectiveRangeStands}
                  />
                </div>
              </div>
              <span className="helper-note">
                En rango efectivo (&lt; ½ alcance) cada stand gana +1 Barrage.
              </span>
            </>
          )}
        </div>

        {/* Modificadores tácticos */}
        <div className="combat-controls__group">
          <span className="field-label">Modificadores</span>
          <div className="toggle-list">
            <label
              className={`toggle-pill ${combat.charged && isMelee ? 'toggle-pill--active' : ''} ${
                !isMelee ? 'toggle-pill--disabled' : ''
              }`}
            >
              <input
                type="checkbox"
                checked={isMelee && combat.charged}
                disabled={!isMelee}
                onChange={(e) => onChangeCharged(e.target.checked)}
              />
              <span>Carga (Charge)</span>
            </label>

            <label
              className={`toggle-pill ${combat.inspired && isMelee ? 'toggle-pill--active' : ''} ${
                !isMelee ? 'toggle-pill--disabled' : ''
              }`}
            >
              <input
                type="checkbox"
                checked={isMelee && combat.inspired}
                disabled={!isMelee}
                onChange={(e) => onChangeInspired(e.target.checked)}
              />
              <span>Inspirado</span>
            </label>

            <label
              className={`toggle-pill ${combat.aimed && !isMelee ? 'toggle-pill--active' : ''} ${
                isMelee ? 'toggle-pill--disabled' : ''
              }`}
            >
              <input
                type="checkbox"
                checked={!isMelee && combat.aimed}
                disabled={isMelee}
                onChange={(e) => onChangeAimed(e.target.checked)}
              />
              <span>Apuntado (Aimed)</span>
            </label>

            <label
              className={`toggle-pill ${combat.cover && !isMelee ? 'toggle-pill--active' : ''} ${
                isMelee ? 'toggle-pill--disabled' : ''
              }`}
            >
              <input
                type="checkbox"
                checked={!isMelee && combat.cover}
                disabled={isMelee}
                onChange={(e) => onChangeCover(e.target.checked)}
              />
              <span>Cobertura</span>
            </label>
          </div>

          {isMelee && combat.charged && (
            <div style={{ marginTop: '0.25rem' }}>
              <span className="field-label">Fase de carga</span>
              <div className="segmented" role="group" aria-label="Fase de carga">
                <button
                  type="button"
                  className={`segmented__btn ${
                    combat.chargePhase === 'impact_and_clash' ? 'segmented__btn--active' : ''
                  }`}
                  aria-pressed={combat.chargePhase === 'impact_and_clash'}
                  onClick={() => onChangeChargePhase('impact_and_clash')}
                >
                  Impact + Clash
                </button>
                <button
                  type="button"
                  className={`segmented__btn ${
                    combat.chargePhase === 'impact_only' ? 'segmented__btn--active' : ''
                  }`}
                  aria-pressed={combat.chargePhase === 'impact_only'}
                  onClick={() => onChangeChargePhase('impact_only')}
                >
                  Solo Impact
                </button>
                <button
                  type="button"
                  className={`segmented__btn ${
                    combat.chargePhase === 'clash_only' ? 'segmented__btn--active' : ''
                  }`}
                  aria-pressed={combat.chargePhase === 'clash_only'}
                  onClick={() => onChangeChargePhase('clash_only')}
                >
                  Solo Clash
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer: Iteraciones + Botón Simular */}
      <div className="combat-controls__footer">
        <div className="iterations-box">
          <label className="field-label" htmlFor="simulation-iterations">
            Iteraciones
          </label>
          <input
            id="simulation-iterations"
            type="number"
            className={`field-input tabular-nums ${iterationsError ? 'field-input--error' : ''}`}
            min={MIN_ITERATIONS}
            max={MAX_ITERATIONS}
            step={1000}
            value={iterationsRaw}
            aria-invalid={Boolean(iterationsError)}
            aria-describedby={iterationsError ? 'iterations-error' : undefined}
            onChange={(e) => onChangeIterationsRaw(e.target.value)}
          />
          {iterationsError && (
            <span id="iterations-error" className="iterations-error" role="alert">
              {iterationsError}
            </span>
          )}
        </div>

        <div className="simulate-cta">
          {isStale && <span className="badge badge--warning">Cambios pendientes</span>}
          <button
            type="button"
            className="btn btn--primary simulate-btn"
            disabled={!canSimulate}
            onClick={onSimulate}
          >
            Simular combate
          </button>
        </div>
      </div>
    </section>
  );
}

