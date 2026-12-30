import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '../../src/App';
import type { CatalogData } from '../../src/types/catalog';

const TEST_CATALOG: CatalogData = {
  schemaVersion: '1.0.0',
  rulesVersion: 'Conquest TLAoK 2026 Test',
  generatedAt: '2026-12-22T00:00:00Z',
  factions: [
    { id: 'hundred-kingdoms', name: 'Hundred Kingdoms', sourcePdf: 'hk.pdf' },
    { id: 'dweghom', name: 'Dweghom', sourcePdf: 'dw.pdf' },
    { id: 'empty-faction', name: 'Facción Vacía', sourcePdf: 'empty.pdf' },
  ],
  specialRules: [
    {
      id: 'shield',
      name: 'Shield',
      scope: 'universal',
      category: 'defense',
      parameterized: false,
      affectsCombat: true,
      description: '+1 Defense frente.',
    },
    {
      id: 'cleave',
      name: 'Cleave',
      scope: 'universal',
      category: 'offense',
      parameterized: true,
      affectsCombat: true,
      description: 'Reduce Defense en X.',
    },
    {
      id: 'impact',
      name: 'Impact',
      scope: 'universal',
      category: 'impact',
      parameterized: true,
      affectsCombat: true,
      description: 'Ataques de impacto al cargar.',
    },
    {
      id: 'barrage',
      name: 'Barrage',
      scope: 'universal',
      category: 'ranged',
      parameterized: true,
      hasRange: true,
      affectsCombat: true,
      description: 'Disparos por stand.',
    },
  ],
  units: [
    {
      id: 'hk-men-at-arms',
      factionId: 'hundred-kingdoms',
      name: 'Men-at-Arms',
      unitClass: 'infantry',
      category: 'regiment',
      modelsPerStand: 4,
      size: { min: 3, default: 3, max: 12 },
      stats: { march: 5, volley: 1, clash: 2, attacks: 4, wounds: 4, resolve: 2, defense: 2, evasion: 1 },
      specialRules: [{ ruleId: 'shield' }],
    },
    {
      id: 'dw-hold-warriors',
      factionId: 'dweghom',
      name: 'Hold Warriors',
      unitClass: 'infantry',
      category: 'regiment',
      modelsPerStand: 4,
      size: { min: 3, default: 3, max: 12 },
      stats: { march: 5, volley: 1, clash: 3, attacks: 4, wounds: 4, resolve: 3, defense: 3, evasion: 0 },
      specialRules: [{ ruleId: 'shield' }],
    },
    {
      id: 'hk-longbowmen',
      factionId: 'hundred-kingdoms',
      name: 'Longbowmen',
      unitClass: 'infantry',
      category: 'regiment',
      modelsPerStand: 4,
      size: { min: 3, default: 3, max: 12 },
      stats: { march: 5, volley: 2, clash: 1, attacks: 3, wounds: 4, resolve: 2, defense: 1, evasion: 1 },
      specialRules: [{ ruleId: 'barrage', value: 1, range: 24 }],
    },
  ],
};

describe('App integration flows', () => {
  beforeEach(() => {
    window.localStorage?.clear();
    window.sessionStorage?.clear();
  });

  it('selecciona unidades por facción, simula, marca stale al editar y restaura sin persistencia', async () => {
    const user = userEvent.setup();
    render(<App catalogData={TEST_CATALOG} />);

    // Seleccionar atacante: Hundred Kingdoms -> Men-at-Arms
    const attackerPanel = screen.getByLabelText('Panel de unidad atacante');
    await user.selectOptions(within(attackerPanel).getByLabelText('Ejército'), 'hundred-kingdoms');
    await user.selectOptions(within(attackerPanel).getByLabelText('Unidad'), 'hk-men-at-arms');

    // Seleccionar defensor: Dweghom -> Hold Warriors
    const defenderPanel = screen.getByLabelText('Panel de unidad defensora');
    await user.selectOptions(within(defenderPanel).getByLabelText('Ejército'), 'dweghom');
    await user.selectOptions(within(defenderPanel).getByLabelText('Unidad'), 'dw-hold-warriors');

    // Ejecutar simulación con 1000 iteraciones
    const iterInput = screen.getByLabelText('Iteraciones');
    await user.clear(iterInput);
    await user.type(iterInput, '1000');
    await user.click(screen.getByRole('button', { name: 'Simular combate' }));

    const results = screen.getByLabelText('Resultados de la simulación');
    expect(within(results).getByText('Actualizado')).toBeInTheDocument();
    expect(within(results).getByText('Ataques con éxito medios')).toBeInTheDocument();
    expect(within(results).getByText('Heridas totales medias')).toBeInTheDocument();

    // Editar Attacks del atacante -> debe aparecer aviso de desactualizado
    const attacksInput = within(attackerPanel).getByLabelText('Attacks (atacante)');
    await user.clear(attacksInput);
    await user.type(attacksInput, '6');
    expect(within(results).getByText('Desactualizado')).toBeInTheDocument();

    // Añadir regla Cleave al atacante
    await user.selectOptions(within(attackerPanel).getByLabelText('Añadir regla especial'), 'cleave');
    await user.click(within(attackerPanel).getByRole('button', { name: '+ Añadir' }));
    expect(within(attackerPanel).getByText('Cleave (1)')).toBeInTheDocument();

    // Ninguna persistencia en almacenamiento web
    if (window.localStorage) {
      expect(window.localStorage.length).toBe(0);
    }
    if (window.sessionStorage) {
      expect(window.sessionStorage.length).toBe(0);
    }

    // Restaurar original solo en atacante
    await user.click(within(attackerPanel).getByRole('button', { name: 'Restaurar original' }));
    expect(within(attackerPanel).queryByText('Cleave (1)')).not.toBeInTheDocument();
    expect((attacksInput as HTMLInputElement).value).toBe('4');
  });

  it('valida iteraciones inválidas, Charge→Inspired por defecto y estados de error JSON/facción vacía', async () => {
    const user = userEvent.setup();
    render(<App catalogData={TEST_CATALOG} />);

    // Facción vacía muestra aviso (FR-022)
    const attackerPanel = screen.getByLabelText('Panel de unidad atacante');
    await user.selectOptions(within(attackerPanel).getByLabelText('Ejército'), 'empty-faction');
    expect(
      within(attackerPanel).getByText(/no tiene unidades registradas/i)
    ).toBeInTheDocument();

    // Charge marca Inspired por defecto y permite desmarcarlo
    const chargeCheckbox = screen.getByLabelText('Carga (Charge)');
    const inspiredCheckbox = screen.getByLabelText('Inspirado');
    expect(inspiredCheckbox).not.toBeChecked();
    await user.click(chargeCheckbox);
    expect(inspiredCheckbox).toBeChecked();
    expect(screen.getByRole('group', { name: 'Fase de carga' })).toBeInTheDocument();
    await user.click(inspiredCheckbox);
    expect(inspiredCheckbox).not.toBeChecked();

    // Cambiar a distancia deshabilita Charge y habilita Aimed
    await user.click(screen.getByRole('button', { name: 'A distancia' }));
    expect(chargeCheckbox).toBeDisabled();
    expect(screen.getByLabelText('Apuntado (Aimed)')).toBeEnabled();

    // Iteraciones inválidas bloquean simulación
    const iterInput = screen.getByLabelText('Iteraciones');
    await user.clear(iterInput);
    await user.type(iterInput, '0');
    expect(screen.getByRole('alert')).toHaveTextContent(/entre 1 y 500\.000/i);
    expect(screen.getByRole('button', { name: 'Simular combate' })).toBeDisabled();
  });

  it('muestra banner de error cuando el catálogo JSON está corrupto o vacío (FR-022)', () => {
    render(<App catalogData={{}} />);
    expect(screen.getByRole('alert')).toHaveTextContent(/Error al cargar el catálogo JSON/i);
  });
});
