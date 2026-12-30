import './AppHeader.css';

interface AppHeaderProps {
  rulesVersion: string;
  factionCount: number;
  unitCount: number;
}

export function AppHeader({ rulesVersion, factionCount, unitCount }: AppHeaderProps) {
  return (
    <header className="app-header">
      <div className="app-header__brand">
        <h1 className="app-header__title">Conquest — Calculadora de Daños</h1>
        <p className="app-header__subtitle">
          Simulación Monte Carlo para <em>The Last Argument of Kings</em> (cambios de unidad no
          persistentes)
        </p>
      </div>
      <div className="app-header__meta">
        <span className="badge badge--gold">{rulesVersion}</span>
        {factionCount > 0 && (
          <span className="badge badge--muted tabular-nums">
            {factionCount} ejércitos · {unitCount} unidades
          </span>
        )}
      </div>
    </header>
  );
}

