import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const SCRATCH_DIR = path.join(
  'C:',
  'Users',
  'User',
  '.gemini',
  'antigravity',
  'brain',
  '24cd66a8-0862-49af-9fe4-f770272efe43',
  'scratch',
  'factions'
);

const FACTIONS = [
  {
    id: 'hundred-kingdoms',
    name: 'Hundred Kingdoms',
    accentColor: '#c9a24b',
    sourcePdf:
      'https://www.para-bellum.com/wp-content/uploads/2026/08/HUNDRED-KINGDOMS-TLAOK-THE-ORDERS-UPDATE.pdf',
  },
  {
    id: 'spires',
    name: 'Spires',
    accentColor: '#7c6bc4',
    sourcePdf:
      'https://www.para-bellum.com/wp-content/uploads/2026/06/Spires-TLAOK-2026-Wave-and-Thunder-Update.pdf',
  },
  {
    id: 'dweghom',
    name: 'Dweghom',
    accentColor: '#c96f3b',
    sourcePdf:
      'https://www.para-bellum.com/wp-content/uploads/2026/11/DWEGHOM-TLAOK-November-10th-2026.pdf',
  },
  {
    id: 'nords',
    name: 'Nords',
    accentColor: '#5da0c9',
    sourcePdf:
      'https://www.para-bellum.com/wp-content/uploads/2026/04/NORDS-TLAOK-2026-POST-ADEPTICON-UPDATE-April-17th-typo-fix.pdf',
  },
  {
    id: 'wadrhun',
    name: "W'adrhun",
    accentColor: '#b94e48',
    sourcePdf:
      'https://www.para-bellum.com/wp-content/uploads/2026/03/W_adrhun-TLAOK-2026-POST-ADEPTICON.pdf',
  },
  {
    id: 'old-dominion',
    name: 'Old Dominion',
    accentColor: '#6f8f7a',
    sourcePdf:
      'https://www.para-bellum.com/wp-content/uploads/2026/09/Old-Dominion-TLAOK-2026-TAINTED-EARTH-UPDATE.pdf',
  },
  {
    id: 'city-states',
    name: 'City States',
    accentColor: '#4c88c4',
    sourcePdf:
      'https://www.para-bellum.com/wp-content/uploads/2026/11/CITY-STATES-TLAOK-2026-November-Wording-Update-26th.pdf',
  },
  {
    id: 'sorcerer-kings',
    name: 'Sorcerer Kings',
    accentColor: '#d48c3e',
    sourcePdf:
      'https://www.para-bellum.com/wp-content/uploads/2026/09/Sorcerer-Kings-TLAOK-2026-TAINTED-EARTH-UPDATE.pdf',
  },
  {
    id: 'yoroni',
    name: 'Yoroni',
    accentColor: '#cf5a6e',
    sourcePdf:
      'https://www.para-bellum.com/wp-content/uploads/2026/06/Yoroni-TLAOK-2026-Wave-and-Thunder-Update.pdf',
  },
  {
    id: 'weaver-courts',
    name: 'Weaver Courts',
    accentColor: '#58b39a',
    sourcePdf:
      'https://www.para-bellum.com/wp-content/uploads/2026/05/WEAVER-COURTS-TLAOK-2026-APRIL-UPDATE-Wording-Adjustment-May-13.pdf',
  },
  {
    id: 'scholae',
    name: 'Scholae',
    accentColor: '#5ea4b8',
    sourcePdf:
      'https://www.para-bellum.com/wp-content/uploads/2026/11/SCHOLAE-TLAOK-2026-November-26th.pdf',
  },
];

// Catálogo base de reglas universales (Core Rules 2026 Post-Adepticon, cap. 11)
const UNIVERSAL_RULES = [
  { id: 'acute-senses', name: 'Acute Senses', category: 'ranged', parameterized: false, affectsCombat: false, classification: 'non-combat', description: 'Permite ignorar restricciones de línea de visión en ciertas condiciones (no altera directamente la tirada base).' },
  { id: 'aimed-shot', name: 'Aimed Shot', labelEs: 'Disparo apuntado', category: 'ranged', parameterized: false, affectsCombat: true, classification: 'automated', description: '+1 a Volley (si ya es 5+, re-lanza fallos de 6 natural).' },
  { id: 'arcing-fire', name: 'Arcing Fire', labelEs: 'Tiro parabólico', category: 'ranged', parameterized: false, affectsCombat: true, classification: 'automated', description: 'Con Aimed Shot, -1 a Volley y cuenta como línea clara.' },
  { id: 'armor-piercing', name: 'Armor Piercing', labelEs: 'Perforante', category: 'ranged', parameterized: true, affectsCombat: true, classification: 'automated', description: 'Reduce la Defense del objetivo en X en ataques de Volley o hechizos.' },
  { id: 'aura-of-death', name: 'Aura of Death', category: 'offense', parameterized: true, affectsCombat: false, classification: 'partial-manual', description: 'Causa X impactos automáticos al final de la activación fuera del Clash/Volley.' },
  { id: 'barrage', name: 'Barrage', labelEs: 'Descarga', category: 'ranged', parameterized: true, hasRange: true, affectsCombat: true, classification: 'automated', description: 'Cada stand realiza X ataques a distancia hasta el alcance indicado (+1 en rango efectivo < ½).' },
  { id: 'bastion', name: 'Bastion', labelEs: 'Bastión', category: 'defense', parameterized: true, affectsCombat: true, classification: 'automated', description: '+X a Defense (ignorado por Linebreaker en Clash e Impact).' },
  { id: 'blessed', name: 'Blessed', category: 'general', parameterized: false, affectsCombat: false, classification: 'partial-manual', description: 'Permite repetir ciertos resultados según la carta o evento.' },
  { id: 'bravery', name: 'Bravery', labelEs: 'Valentía', category: 'morale', parameterized: false, affectsCombat: true, classification: 'automated', description: 'Ignora los efectos de Terrifying (X).' },
  { id: 'brittle', name: 'Brittle', labelEs: 'Frágil', category: 'defense', parameterized: false, affectsCombat: true, classification: 'automated', description: 'En Clash/Charge convierte 2 éxitos de defensa en fallos por Flanco y 4 por Retaguardia.' },
  { id: 'brutal-impact', name: 'Brutal Impact', labelEs: 'Impacto brutal', category: 'impact', parameterized: true, affectsCombat: true, classification: 'automated', description: 'Los Impact Attacks reducen la Defense del objetivo en X.' },
  { id: 'cleave', name: 'Cleave', labelEs: 'Hender', category: 'melee', parameterized: true, affectsCombat: true, classification: 'automated', description: 'Los ataques en Clash reducen la Defense del objetivo en X.' },
  { id: 'counter-attack', name: 'Counter-Attack', labelEs: 'Contraataque', category: 'defense', parameterized: false, affectsCombat: false, classification: 'partial-manual', description: 'Devuelve 1 impacto al atacante por cada 6 natural en su tirada de Clash.' },
  { id: 'dauntless', name: 'Dauntless', labelEs: 'Intrépido', category: 'melee', parameterized: false, affectsCombat: true, classification: 'automated', description: 'Cuenta siempre como Inspired y anula el bloqueo de Dread.' },
  { id: 'deadly-blades', name: 'Deadly Blades', labelEs: 'Hojas letales', category: 'melee', parameterized: false, affectsCombat: true, classification: 'automated', description: 'En Clash, cada fallo de Defense con 6 natural inflige 2 heridas en vez de 1.' },
  { id: 'deadly-shot', name: 'Deadly Shot', labelEs: 'Disparo letal', category: 'ranged', parameterized: false, affectsCombat: true, classification: 'automated', description: 'En Volley, cada fallo de Defense con 6 natural inflige 2 heridas en vez de 1.' },
  { id: 'deadshots', name: 'Deadshots', labelEs: 'Tiradores de élite', category: 'ranged', parameterized: false, affectsCombat: true, classification: 'automated', description: 'Cuenta siempre como Aimed Shot en Volley.' },
  { id: 'decay', name: 'Decay', category: 'offense', parameterized: true, affectsCombat: false, classification: 'partial-manual', description: 'Aplica heridas diferidas por deterioro al final de la ronda.' },
  { id: 'devout', name: 'Devout', category: 'general', parameterized: false, affectsCombat: false, classification: 'non-combat', description: 'Bonifica interacciones con plegarias o facción.' },
  { id: 'dread', name: 'Dread', labelEs: 'Pavor', category: 'defense', parameterized: false, affectsCombat: true, classification: 'automated', description: 'Impide que el enemigo en contacto se beneficie de Inspired (salvo Dauntless).' },
  { id: 'fearless', name: 'Fearless', labelEs: 'Sin miedo', category: 'morale', parameterized: false, affectsCombat: true, classification: 'automated', description: 'Ignora los efectos de Terrifying (X).' },
  { id: 'fiend-hunter', name: 'Fiend Hunter', labelEs: 'Cazador de monstruos', category: 'offense', parameterized: false, affectsCombat: true, classification: 'automated', description: 'Re-lanza impactos fallidos contra unidades Brute y Monster.' },
  { id: 'flawless-strikes', name: 'Flawless Strikes', labelEs: 'Golpes impecables', category: 'melee', parameterized: false, affectsCombat: true, classification: 'automated', description: 'En Clash, el defensor no puede usar Defense contra impactos con 1 natural (sí Evasion).' },
  { id: 'fluid-formation', name: 'Fluid Formation', category: 'general', parameterized: false, affectsCombat: false, classification: 'non-combat', description: 'Mejora las reformas gratuitas de movimiento.' },
  { id: 'flurry', name: 'Flurry', labelEs: 'Tormenta de golpes', category: 'melee', parameterized: false, affectsCombat: true, classification: 'automated', description: 'Re-lanza impactos fallidos en Clash.' },
  { id: 'fly', name: 'Fly', category: 'general', parameterized: false, affectsCombat: false, classification: 'non-combat', description: 'Permite ignorar terreno y regimientos al mover.' },
  { id: 'fury', name: 'Fury', labelEs: 'Furia', category: 'melee', parameterized: false, affectsCombat: true, classification: 'automated', description: '+1 Attacks al cargar.' },
  { id: 'glorious-charge', name: 'Glorious Charge', labelEs: 'Carga gloriosa', category: 'impact', parameterized: false, affectsCombat: true, classification: 'automated', description: 'Al cargar, los Impact Attacks ganan +1 Clash y Terrifying (1).' },
  { id: 'hardened', name: 'Hardened', labelEs: 'Endurecido', category: 'defense', parameterized: true, affectsCombat: true, classification: 'automated', description: 'Reduce Cleave, Brutal Impact y Armor Piercing recibidos en X.' },
  { id: 'impact', name: 'Impact', labelEs: 'Impacto', category: 'impact', parameterized: true, affectsCombat: true, classification: 'automated', description: 'Cada stand de la unidad aporta X Impact Attacks al cargar (no usa Inspired).' },
  { id: 'indomitable', name: 'Indomitable', labelEs: 'Indomable', category: 'morale', parameterized: true, affectsCombat: true, classification: 'automated', description: 'Convierte X Morale Tests fallidos en éxitos (aplica también en Retaguardia).' },
  { id: 'iron-discipline', name: 'Iron Discipline', labelEs: 'Disciplina de hierro', category: 'morale', parameterized: false, affectsCombat: true, classification: 'automated', description: 'Conserva Support y evita re-roll/fallo automático de moral en Flanco y Retaguardia.' },
  { id: 'juggernaut', name: 'Juggernaut', category: 'general', parameterized: false, affectsCombat: false, classification: 'non-combat', description: 'Ignora penalizaciones al atravesar terreno en carga.' },
  { id: 'lead-the-charge', name: 'Lead the Charge', category: 'general', parameterized: false, affectsCombat: false, classification: 'non-combat', description: 'Bonifica la tirada de distancia de carga.' },
  { id: 'linebreaker', name: 'Linebreaker', labelEs: 'Rompelíneas', category: 'offense', parameterized: false, affectsCombat: true, classification: 'automated', description: 'Ignora Shield y Bastion (X) en Clash e Impact Attacks.' },
  { id: 'longshot', name: 'Longshot', labelEs: 'Tiro largo', category: 'ranged', parameterized: false, affectsCombat: true, classification: 'automated', description: 'Todo el alcance de Barrage cuenta como rango efectivo (+1 Barrage).' },
  { id: 'loose-formation', name: 'Loose Formation', labelEs: 'Formación abierta', category: 'defense', parameterized: false, affectsCombat: true, classification: 'automated', description: 'Divide a la mitad (redondeando arriba) Barrage entrante y no realiza Impact Attacks.' },
  { id: 'oblivious', name: 'Oblivious', labelEs: 'Impasible', category: 'morale', parameterized: false, affectsCombat: true, classification: 'automated', description: 'Sufre 1 herida por cada 2 Morale Tests fallidos (redondeando hacia arriba).' },
  { id: 'opportunists', name: 'Opportunists', labelEs: 'Oportunistas', category: 'offense', parameterized: false, affectsCombat: true, classification: 'automated', description: 'Re-lanza impactos fallidos en Clash/Volley contra Flanco o Retaguardia.' },
  { id: 'parry', name: 'Parry', labelEs: 'Parada', category: 'defense', parameterized: false, affectsCombat: true, classification: 'automated', description: 'Impide al enemigo trabado re-lanzar impactos fallidos en Clash.' },
  { id: 'phalanx', name: 'Phalanx', labelEs: 'Falange', category: 'defense', parameterized: false, affectsCombat: true, classification: 'automated', description: '+1 Defense y +1 Resolve contra el arco frontal; impide usar Inspired.' },
  { id: 'precise-shot', name: 'Precise Shot', labelEs: 'Disparo preciso', category: 'ranged', parameterized: false, affectsCombat: true, classification: 'automated', description: 'En Volley, el defensor no puede usar Defense contra impactos con 1 natural (sí Evasion).' },
  { id: 'priest', name: 'Priest', category: 'general', parameterized: true, affectsCombat: false, classification: 'non-combat', description: 'Nivel de devoción/plegaria fuera de la tirada de combate.' },
  { id: 'rapid-volley', name: 'Rapid Volley', labelEs: 'Descarga rápida', category: 'ranged', parameterized: false, affectsCombat: true, classification: 'automated', description: 'En Volley, cada impacto de 1 natural genera +1 impacto automático adicional.' },
  { id: 'relentless-blows', name: 'Relentless Blows', labelEs: 'Golpes implacables', category: 'melee', parameterized: false, affectsCombat: true, classification: 'automated', description: 'En Clash, cada impacto de 1 natural genera +1 impacto automático adicional.' },
  { id: 'shield', name: 'Shield', labelEs: 'Escudo', category: 'defense', parameterized: false, affectsCombat: true, classification: 'automated', description: '+1 Defense contra ataques en el arco frontal.' },
  { id: 'shock', name: 'Shock', labelEs: 'Carga de choque', category: 'melee', parameterized: false, affectsCombat: true, classification: 'automated', description: '+1 Clash al cargar.' },
  { id: 'smite', name: 'Smite', labelEs: 'Castigo', category: 'melee', parameterized: false, affectsCombat: true, classification: 'automated', description: 'El defensor no puede usar Defense en Clash (sí Evasion).' },
  { id: 'support', name: 'Support', labelEs: 'Apoyo', category: 'melee', parameterized: true, affectsCombat: true, classification: 'automated', description: 'Cada stand no trabado aporta X ataques de apoyo en Clash.' },
  { id: 'sureshot', name: 'Sureshot', labelEs: 'Tiro certero', category: 'ranged', parameterized: false, affectsCombat: true, classification: 'automated', description: 'Ignora penalización de Cover en Volley.' },
  { id: 'tenacious', name: 'Tenacious', labelEs: 'Tenaz', category: 'defense', parameterized: true, affectsCombat: true, classification: 'automated', description: 'Convierte X tiradas de Defense fallidas en éxitos.' },
  { id: 'terrifying', name: 'Terrifying', labelEs: 'Aterrador', category: 'morale', parameterized: true, affectsCombat: true, classification: 'automated', description: 'Reduce el Resolve del defensor en X para los Morale Tests.' },
  { id: 'torrential-fire', name: 'Torrential Fire', labelEs: 'Fuego torrencial', category: 'ranged', parameterized: false, affectsCombat: true, classification: 'automated', description: 'En rango efectivo, cada 2 impactos exitosos (redondeando arriba) añaden +1 impacto automático.' },
  { id: 'trample', name: 'Trample', category: 'offense', parameterized: true, affectsCombat: false, classification: 'partial-manual', description: 'Causa X impactos automáticos al final de la activación (sin moral).' },
  { id: 'unstoppable', name: 'Unstoppable', category: 'general', parameterized: false, affectsCombat: false, classification: 'non-combat', description: 'Permite re-lanzar tiradas de carga fallidas.' },
  { id: 'untouchable', name: 'Untouchable', labelEs: 'Intocable', category: 'defense', parameterized: false, affectsCombat: true, classification: 'automated', description: 'Re-lanza tiradas de Defense fallidas con 6 natural.' },
  { id: 'unyielding', name: 'Unyielding', category: 'general', parameterized: false, affectsCombat: false, classification: 'non-combat', description: 'Impide al enemigo capturar una zona de objetivo.' },
  { id: 'vanguard', name: 'Vanguard', category: 'general', parameterized: true, affectsCombat: false, classification: 'non-combat', description: '+X March al entrar desde reservas.' },
  { id: 'weapon-platform', name: 'Weapon Platform', category: 'ranged', parameterized: false, affectsCombat: false, classification: 'non-combat', description: 'Los flancos cuentan como frente para línea de visión de Volley.' },
  { id: 'wizard', name: 'Wizard', category: 'general', parameterized: true, affectsCombat: false, classification: 'non-combat', description: 'Nivel mágico para Spellcasting Actions.' },
];

const RULE_BY_ID = new Map(UNIVERSAL_RULES.map((r) => [r.id, { ...r, scope: 'universal' }]));

function slugify(input) {
  return input
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseStatToken(tok) {
  if (!tok || tok === '-' || tok === '–' || tok === '—') return 0;
  const n = Number.parseInt(tok, 10);
  return Number.isNaN(n) ? 0 : n;
}

function normalizeUnitClass(raw) {
  const lower = raw.toLowerCase();
  if (lower.includes('monster')) return 'monster';
  if (lower.includes('cavalry')) return 'cavalry';
  if (lower.includes('chariot')) return 'chariot';
  if (lower.includes('brute')) return 'brute';
  return 'infantry';
}

function splitTopLevelCommas(str) {
  const parts = [];
  let depth = 0;
  let current = '';
  for (const ch of str) {
    if (ch === '(') depth += 1;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    if (ch === ',' && depth === 0) {
      if (current.trim()) parts.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

function upsertFactionRule(id, name, factionId, extras = {}) {
  if (RULE_BY_ID.has(id)) return RULE_BY_ID.get(id);
  const def = {
    id,
    name: name.trim(),
    scope: 'faction',
    factionId,
    category: extras.category ?? 'general',
    parameterized: Boolean(extras.parameterized),
    ...(extras.hasRange ? { hasRange: true } : {}),
    affectsCombat: Boolean(extras.affectsCombat),
    classification: extras.classification ?? (extras.affectsCombat ? 'automated' : 'non-combat'),
    description:
      extras.description ??
      'Regla especial de facción (consulta el PDF oficial 2026; si tiene efecto condicional en combate, ajusta las estadísticas o añade la regla universal equivalente).',
    ...(extras.effects ? { effects: extras.effects } : {}),
  };
  RULE_BY_ID.set(id, def);
  return def;
}

const RULE_ALIASES = new Map([
  ['flawless-strike', 'flawless-strikes'],
  ['opportunist', 'opportunists'],
  ['bodyguard', 'bodyguards'],
  ['lethal-demise-2', 'lethal-demise'],
  ['animate-vessel', 'animate-vessel'],
  ['fearsome', 'terrifying'],
]);

function parseSpecialRulesString(rawRules, factionId) {
  if (!rawRules) return [];
  // Limpia saltos extra, normaliza comillas y corta prosa de habilidades pegadas (p. ej. W'adrhun/Nords/Yoroni)
  let cleaned = rawRules
    .replace(/[”″]/g, '"')
    .replace(/''/g, '"')
    .replace(/[’]/g, "'")
    .replace(/\s+/g, ' ')
    .replace(/\.+\s*(?=[A-Z])/g, ', ')
    .replace(/\.\s*$/, '')
    .trim();

  // Cortar cualquier habilidad tipo "Nombre [Chant]: ...", "Nombre: When ...", "Hurl It! - ..."
  cleaned = cleaned.replace(/\s+[A-Z][A-Za-z'\s]+(?:\[[^\]]+\]\s*)?:\s.*$/, '').trim();
  cleaned = cleaned.replace(/\s+[A-Z][A-Za-z'\s]+!\s*-\s.*$/, '').trim();
  cleaned = cleaned.replace(/\s+(?:When|While|Should)\s+this\b.*$/i, '').trim();
  cleaned = cleaned.replace(/\s+All\s+Tiers\b.*$/i, '').trim();

  // Normaliza patrones de Barrage + Range variados entre PDFs
  cleaned = cleaned.replace(
    /Barrage\s*\(?\s*(\d+)\s*\)?\s*,?\s*Range\s*\(?\s*(\d+)\s*"\s*\)?/gi,
    'Barrage ($1) ($2")'
  );
  // Normaliza "Impact 2" / "Cleave 1" sin paréntesis
  cleaned = cleaned.replace(
    /\b(Cleave|Brutal Impact|Armor Piercing|Hardened|Terrifying|Impact|Support|Tenacious|Indomitable|Bastion|Vanguard|Wizard|Priest|Trample|Decay|Aura of Death)\s+\(?\s*(\d+)\s*\)?/gi,
    '$1 ($2)'
  );

  const refs = [];
  const seen = new Set();
  const pushRef = (ref) => {
    const existing = refs.find((r) => r.ruleId === ref.ruleId);
    if (existing) {
      if (ref.value !== undefined) existing.value = Math.max(existing.value ?? 0, ref.value);
      if (ref.range !== undefined) existing.range = Math.max(existing.range ?? 0, ref.range);
      return;
    }
    if (!seen.has(ref.ruleId)) {
      seen.add(ref.ruleId);
      refs.push(ref);
    }
  };

  const tokens = splitTopLevelCommas(cleaned);
  for (const token of tokens) {
    // Manejo especial para Barrage (X) (Y", SubRule1, SubRule2)
    const barrageMatch = token.match(/^Barrage\s*\(\s*(\d+)\s*\)\s*\(\s*([^)]*)\s*\)/i);
    if (barrageMatch) {
      const value = Number.parseInt(barrageMatch[1], 10);
      const inner = barrageMatch[2];
      const rangeMatch = inner.match(/(\d+)\s*"/);
      const ref = { ruleId: 'barrage', value };
      if (rangeMatch) {
        ref.range = Number.parseInt(rangeMatch[1], 10);
      }
      pushRef(ref);

      // Sub-reglas dentro del segundo paréntesis de Barrage
      const rest = inner.replace(/\d+\s*"\s*,?/, '').trim();
      if (rest) {
        for (const sub of parseSpecialRulesString(rest, factionId)) {
          pushRef(sub);
        }
      }
      continue;
    }

    // Regla estándar con posible valor numérico: "Cleave (2)"
    let cleanTok = token.replace(/^and\s+/i, '').trim();
    // Si una regla vino seguida de texto de habilidad ("Fearless Cultists of War..."), recortar tras el cierre de paréntesis o regla universal conocida
    const trailingAbility = cleanTok.match(/^([A-Za-z][A-Za-z0-9\s\-']+?\(\s*\d+\s*\))\s+[A-Z]/);
    if (trailingAbility) {
      cleanTok = trailingAbility[1].trim();
    }
    if (
      !cleanTok ||
      cleanTok.length > 44 ||
      /^none$/i.test(cleanTok) ||
      /^range\b/i.test(cleanTok) ||
      /^—$/.test(cleanTok) ||
      /^-$/.test(cleanTok)
    ) {
      continue;
    }
    if (
      /^(Special|Rules|May|This|When|If|Battlefield|Regiment|Command|Draw|Overcharged|Spells|Flank)$/i.test(
        cleanTok
      )
    ) {
      continue;
    }

    const paramMatch = cleanTok.match(/^([A-Za-z][A-Za-z0-9\s\-+']+?)\s*\(\s*\+?(\d+)\s*\)$/);
    if (paramMatch) {
      const rawName = paramMatch[1].trim();
      const val = Number.parseInt(paramMatch[2], 10);
      const rawId = slugify(rawName);
      const id = RULE_ALIASES.get(rawId) ?? rawId;
      if (!id) continue;
      if (!RULE_BY_ID.has(id)) {
        upsertFactionRule(id, rawName, factionId, {
          parameterized: true,
          affectsCombat: false,
          classification: 'partial-manual',
        });
      }
      pushRef({ ruleId: id, value: val });
      continue;
    }

    const rawId = slugify(cleanTok);
    const id = RULE_ALIASES.get(rawId) ?? rawId;
    if (!id || id.length < 3 || /^\d+$/.test(id)) continue;
    if (id.includes('-chant-') || id.includes('-when-this') || id.includes('-while-this')) continue;
    if (!RULE_BY_ID.has(id)) {
      upsertFactionRule(id, cleanTok, factionId, {
        parameterized: false,
        affectsCombat: false,
        classification: 'non-combat',
      });
    }
    pushRef({ ruleId: id });
  }

  return refs;
}

async function ensurePdfFile(faction) {
  const scratchPath = path.join(SCRATCH_DIR, `${faction.id}.pdf`);
  if (fs.existsSync(scratchPath)) return scratchPath;

  const tmpDir = path.join(os.tmpdir(), 'conquest-tlaok-2026-pdfs');
  fs.mkdirSync(tmpDir, { recursive: true });
  const tmpPath = path.join(tmpDir, `${faction.id}.pdf`);
  if (fs.existsSync(tmpPath)) return tmpPath;

  console.log(`Downloading ${faction.id} from ${faction.sourcePdf}...`);
  const res = await fetch(faction.sourcePdf);
  if (!res.ok) throw new Error(`HTTP ${res.status} downloading ${faction.sourcePdf}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(tmpPath, buf);
  return tmpPath;
}

function cleanUnitName(raw) {
  return raw
    .replace(/^\d+\s+/, '')
    .replace(/MODULAR\s+R\s*EGIMENT\s+STANDS/gi, '')
    .replace(/^(?:I?M?ENT\s+STANDS\s+)/i, '')
    .replace(/^Warlord's\s+Battlefield\s+Role\s+/i, '')
    .replace(/R\s*EGIMENTS/gi, '')
    .replace(/MONSTERS/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isLikelyBadName(name) {
  if (!name || name.length < 2 || name.length > 52) return true;
  if (/Points|Per Stand|Upgrade|Heirloom|Mastery|Artefact|Banner|Officer|Auxiliary|Standard|Vault|Armoury|Spells|Character/i.test(name)) {
    return true;
  }
  return false;
}

function extractUnitsFromPageText(rawText, faction, pageNum) {
  const text = rawText.replace(/[’]/g, "'").replace(/[”″]/g, '"').replace(/\s+/g, ' ').trim();
  const units = [];

  // Ignorar páginas de catálogo de personajes / mejoras / reglas
  if (/Character Upgrades|Warband\s+Mainstay|From the Vault|CHAR ACTERS AND CHAR ACTER/i.test(text)) {
    return units;
  }
  if (/May purchase a single/i.test(text)) {
    return units;
  }

  // Encontrar todos los encabezados de tabla de perfil de unidad (no Character Supremacy)
  const statRowRegex =
    /(Infantry|Cavalry|Brute|Monster|Chariot)\s+(Light|Medium|Heavy)\s+(-|–|\d+)\s+(-|–|\d+)\s+(-|–|\d+)\s+(-|–|\d+)\s+(-|–|\d+)\s+(-|–|\d+)\s+(-|–|\d+)\s+(-|–|\d+)/gi;

  const matches = [...text.matchAll(statRowRegex)];
  if (matches.length === 0) return units;

  for (let i = 0; i < matches.length; i += 1) {
    const m = matches[i];
    const prevEnd = i === 0 ? 0 : matches[i - 1].index + matches[i - 1][0].length;
    const nextStart = i + 1 < matches.length ? matches[i + 1].index : text.length;

    const beforeChunk = text.slice(prevEnd, m.index).trim();
    const afterChunk = text.slice(m.index + m[0].length, nextStart).trim();

    // Ignorar filas de Character Stand que colaron
    if (/Character\s*•\s*This Character Stand|Supremacy\s+(Infantry|Cavalry|Brute|Monster)/i.test(afterChunk + ' ' + beforeChunk)) {
      continue;
    }

    // Buscar el encabezado "<Nombre> <base> Points [/ +<perStand> Per Stand]" más cercano antes del bloque
    const headerRegex = /([A-Z][A-Za-z0-9'\-\s]{2,48}?)\s+(\d{2,4})\s+Points(?:\s*\/\s*\+?(\d{2,3})\s*(?:per|Per)\s*stand)?/g;
    const headerMatches = [...beforeChunk.matchAll(headerRegex)];
    let name = '';
    let basePoints;
    let perStandPoints;

    if (headerMatches.length > 0) {
      const hm = headerMatches[headerMatches.length - 1];
      name = cleanUnitName(hm[1]);
      basePoints = Number.parseInt(hm[2], 10);
      if (hm[3]) perStandPoints = Number.parseInt(hm[3], 10);
    }

    // Fallback si el encabezado viene muy cerca del inicio de página
    if (isLikelyBadName(name)) {
      const firstHeader = beforeChunk.match(/^([A-Z][A-Za-z0-9'\-\s]{2,48}?)\s+(\d{2,4})\s+Points/);
      if (firstHeader) {
        name = cleanUnitName(firstHeader[1]);
        basePoints = Number.parseInt(firstHeader[2], 10);
      }
    }

    if (isLikelyBadName(name)) continue;

    // Extraer Special Rules dentro de afterChunk
    const srMatch = afterChunk.match(
      /Special Rules\s*:?\s*(.+?)(?=\s*(?:Battlefield Role|Regiment\b|Command Special Rules|Draw Events|Overcharged|May take|Any\s+[A-Z]|Spells:|Blood to be|Proven Warriors|Visage:|Take Flight!|Gain Spirit|Sweeping Step|$))/i
    );
    const specialRules = srMatch ? parseSpecialRulesString(srMatch[1], faction.id) : [];

    // Extraer tamaño y miniaturas por stand
    const unitClass = normalizeUnitClass(m[1]);
    const category = unitClass === 'monster' ? 'monster' : 'regiment';
    let defaultStands = unitClass === 'monster' || unitClass === 'chariot' ? 1 : 3;
    let modelsPerStand = unitClass === 'infantry' ? 4 : 1;
    let maxStands;

    const sizeMatch = afterChunk.match(
      /This Regiment is comprised of\s+(\d+)\s+[A-Za-z\s]*?Stands?\s+with\s+(\d+)\s+Models?\s+on/i
    );
    if (sizeMatch) {
      defaultStands = Number.parseInt(sizeMatch[1], 10);
      modelsPerStand = Number.parseInt(sizeMatch[2], 10);
    }
    const maxMatch = afterChunk.match(/maximum of\s+(\d+)\s+Stands?/i);
    if (maxMatch) {
      maxStands = Number.parseInt(maxMatch[1], 10);
    }

    const stats = {
      march: parseStatToken(m[3]),
      volley: parseStatToken(m[4]),
      clash: parseStatToken(m[5]),
      attacks: parseStatToken(m[6]),
      wounds: Math.max(1, parseStatToken(m[7])),
      resolve: parseStatToken(m[8]),
      defense: parseStatToken(m[9]),
      evasion: parseStatToken(m[10]),
    };

    const id = `${faction.id}-${slugify(name)}`;
    units.push({
      id,
      factionId: faction.id,
      name,
      unitClass,
      category,
      modelsPerStand,
      size: {
        min: 1,
        default: Math.max(1, defaultStands),
        ...(maxStands && maxStands >= defaultStands ? { max: maxStands } : {}),
      },
      stats,
      specialRules,
      ...(basePoints !== undefined
        ? { points: { base: basePoints, ...(perStandPoints !== undefined ? { perStand: perStandPoints } : {}) } }
        : {}),
      _page: pageNum,
    });
  }

  return units;
}

async function main() {
  const allUnits = [];
  const seenUnitIds = new Set();
  const factionCounts = [];

  for (const faction of FACTIONS) {
    const pdfPath = await ensurePdfFile(faction);
    const data = new Uint8Array(fs.readFileSync(pdfPath));
    const doc = await getDocument({ data, verbosity: 0 }).promise;
    let count = 0;

    for (let p = 1; p <= doc.numPages; p += 1) {
      const page = await doc.getPage(p);
      const tc = await page.getTextContent();
      const rawText = tc.items.map((item) => item.str).join(' ');
      const extracted = extractUnitsFromPageText(rawText, faction, p);
      for (const u of extracted) {
        if (seenUnitIds.has(u.id)) continue;
        seenUnitIds.add(u.id);
        delete u._page;
        allUnits.push(u);
        count += 1;
      }
    }

    factionCounts.push({ id: faction.id, name: faction.name, count });
    console.log(`Extracted ${faction.name}: ${count} units`);
  }

  const specialRules = [...RULE_BY_ID.values()].sort((a, b) => {
    if (a.scope !== b.scope) return a.scope === 'universal' ? -1 : 1;
    return a.name.localeCompare(b.name, 'en');
  });

  const catalog = {
    schemaVersion: '1.0.0',
    rulesVersion: 'Conquest TLAoK 2026 Post-Adepticon',
    generatedAt: new Date().toISOString(),
    factions: FACTIONS,
    specialRules,
    units: allUnits.sort((a, b) => {
      if (a.factionId !== b.factionId) return a.factionId.localeCompare(b.factionId);
      return a.name.localeCompare(b.name, 'en');
    }),
  };

  const outPath = path.resolve('src/data/catalog.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(catalog, null, 2) + '\n', 'utf8');

  // Emitir informe de cobertura (U1)
  const automated = specialRules.filter((r) => r.classification === 'automated');
  const partial = specialRules.filter((r) => r.classification === 'partial-manual');
  const nonCombat = specialRules.filter((r) => r.classification === 'non-combat');

  const lines = [
    '# Catalog Coverage Report — Conquest TLAoK 2026',
    '',
    `- **Generated**: ${catalog.generatedAt}`,
    `- **Factions**: ${FACTIONS.length}`,
    `- **Total units (regiments & monsters)**: ${allUnits.length}`,
    `- **Special rules total**: ${specialRules.length} (automated: ${automated.length}, partial-manual: ${partial.length}, non-combat: ${nonCombat.length})`,
    '',
    '## Units per Faction',
    '',
    '| Faction | ID | Units |',
    '|---------|----|------:|',
    ...factionCounts.map((f) => `| ${f.name} | \`${f.id}\` | ${f.count} |`),
    '',
    '## Automated Rules',
    '',
    ...automated.map((r) => `- **${r.name}** (\`${r.id}\`, ${r.scope}): ${r.description}`),
    '',
    '## Partial / Conditional Rules (manual adjustment recommended)',
    '',
    ...partial.map((r) => `- **${r.name}** (\`${r.id}\`, ${r.scope}${r.factionId ? ` / ${r.factionId}` : ''})`),
    '',
    '## Non-Combat / Informative Rules',
    '',
    ...nonCombat.map((r) => `- **${r.name}** (\`${r.id}\`, ${r.scope}${r.factionId ? ` / ${r.factionId}` : ''})`),
    '',
  ];

  const reportPath = path.resolve('specs/001-conquest-damage-calculator/catalog-coverage.md');
  fs.writeFileSync(reportPath, lines.join('\n'), 'utf8');
  console.log(`\nWrote ${outPath} (${allUnits.length} units, ${specialRules.length} rules)`);
  console.log(`Wrote ${reportPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
