# Research & Technical Decisions: Calculadora de Daños de Conquest

**Feature**: `001-conquest-damage-calculator`  
**Date**: 2026-12-22  
**Status**: Complete

## 1. Stack & Build Architecture

- **Decision**: React 19 + TypeScript + Vite (SPA), estilar exclusivamente con Vanilla CSS basado en tokens de diseño en `src/index.css` (sin TailwindCSS), con Vitest + React Testing Library para pruebas unitarias e integración, y ESLint + Prettier para calidad y formato.
- **Rationale**: Cumple al 100 % con la Constitución del proyecto (`.specify/memory/constitution.md`: React.js, Vanilla CSS sin TailwindCSS, Vite para SPA, TypeScript preferido, arquitectura basada en componentes, tests unitarios/integración y Prettier/ESLint). Además, permite ejecución local inmediata (`npm.cmd run dev` / `npm.cmd run build`) sin backend ni base de datos.
- **Alternatives considered**:
  - *Next.js*: Descartado porque no se requiere SSR ni generación en servidor; la aplicación es una calculadora 100 % local en cliente alimentada por JSON estático.
  - *TailwindCSS*: Explícitamente prohibido por la Constitución.
  - *Zustand / Redux*: Innecesarios para el estado de una sola pantalla de 3 paneles; `useReducer` + estado local tipado en React mantiene el estado predecible y fácil de probar.

## 2. Motor de Simulación Monte Carlo (Ejecución Sin Bloquear UI)

- **Decision**: Motor puro en TypeScript (`src/engine/`) desacoplado de React, usando un generador pseudoaleatorio rápido inyectable (`Rng`: `Math.random` en producción y PRNG determinista `mulberry32` en tests para reproducibilidad exacta). Para iteraciones por defecto (`10.000`) se ejecuta de forma síncrona (típicamente `< 15 ms` en Node/navegador moderno); para valores altos (p. ej., `> 50.000`, hasta un máximo seguro de `500.000`), puede ejecutarse en lotes o con un `Web Worker` ligero si se detecta latencia en implementación, manteniendo siempre la interfaz interactiva (`SC-002`: `< 1 s` para 10.000 iteraciones).
- **Rationale**: Un motor puro sin dependencias de React ni del DOM permite cubrir el 100 % de las reglas de *Conquest TLAoK v2.0 (2026 Post-Adepticon)* con pruebas unitarias deterministas y tests estadísticos frente a la esperanza matemática exacta (`SC-004`). Además, usar arrays tipados / contadores simples evita crear objetos basura en cada iteración.
- **Alternatives considered**:
  - *Cálculo analítico cerrado (esperanza matemática / cadenas de Markov)*: El usuario solicitó explícitamente simulación Monte Carlo de `10.000` iteraciones configurables. Además, reglas con acoplamientos no lineales entre pasos (p. ej., `Tenacious (X)`, `Indomitable (X)`, `Brittle`, `Untouchable`, `Counter-Attack`, pérdidas de *stands* entre *Impact* y *Clash* que afectan al bonus de *Resolve*) son muchísimo más fieles y mantenibles simulando iteración a iteración.
  - *Librería externa de estadística*: Añade peso innecesario para tiradas `d6` y agregaciones de medias/probabilidades.

## 3. Reglas Exactas de *Conquest TLAoK v2.0 (2026 Post-Adepticon)*

Contrastadas directamente con el PDF oficial `Conquest_TLAoK-CORE-RULES-2026-POST-ADEPTICON.pdf` (2.ª ed., actualizado enero 2026):

- **Decision**: Codificar el motor siguiendo literalmente las secciones oficiales del PDF:
  1. **Tiradas de d6 y excepciones**: Éxito cuando `roll <= stat` (o modificado). `1` natural es siempre éxito y `6` natural es siempre fallo, **EXCEPTO en las tiradas de Defensa (*Defense Roll*, p. 40 y p. 46)** donde si tanto *Defense* como *Evasion* efectivas son `0`, no se puede superar ninguna salvación (ni siquiera con `1`).
  2. **Regla de apilamiento (*Stacking*, p. 96)**: Las reglas paramétricas `Regla (X)` NO se apilan (prevalece el mayor `X`); las reglas `Regla (+X)` se apilan sumando sobre el valor base (`0` si no la tenía).
  3. **Modificador de *Inspired* (p. 50 y p. 99)**: Se aplica **después** de todos los demás modificadores de *Clash*. Suma `+1` a *Clash*. Si tras otros modificadores *Clash* ya es `5+`, en lugar de `+1` permite **re-lanzar impactos fallidos con `6` natural**. **NO afecta a *Impact Attacks***. Anulado por *Dread* salvo que el atacante tenga *Dauntless*.
  4. **Regla *Clash 6+* (p. 46)**: Si el *Clash* efectivo de un *Stand* es `6+`, gana *Relentless Blows*.
  5. **Acción de Carga e *Impact Attacks* (p. 36)**:
     - Al activar `Carga`, la opción `Inspirado` se marca automáticamente por defecto (el usuario puede desmarcarla).
     - Selector de fase: `Impact + Clash` (por defecto), solo `Impact`, o solo `Clash`.
     - En *Impact*, **todos** los *stands* de la unidad (incluidos los no trabados) aportan `Impact (X)` (si `Loose Formation`, no puede realizar *Impact Attacks*).
     - Los *Impact Attacks* NO se benefician de reglas exclusivas de *Clash* (ni de *Inspired*).
     - En modo `Impact + Clash`, las heridas sufridas por el defensor en *Impact* actualizan el número de *stands* supervivientes del defensor antes de calcular su bonus de *Resolve* y el estado para *Clash* (y si la unidad cae a `0` *stands*, no sigue recibiendo exceso en el contador de *stands* eliminados / aniquilación).
  6. **Ataques de Apoyo (*Support Attacks*, pp. 44 y 100)**: En *Clash*, cada *stand* no trabado contribuye `1` ataque de apoyo (o `X` con `Support (X)`). Se pierden si el enemigo traba por *Flank* o *Rear* (salvo `Iron Discipline`).
  7. **Disparo (*Volley*, pp. 38–41)**:
     - `Clear Shots`: *stands* en rango sin obstrucción (aportan `Barrage (X)`).
     - `Effective Range` (`< ½` del alcance de `Barrage`): cada *stand* en rango efectivo gana **`+1` a su valor `Barrage (X)`** (`Longshot` extiende rango efectivo a todo el alcance).
     - `Aimed Shot` (`Take Aim`): `+1` a *Volley* (si ya es `5+`, re-lanza `6` naturales fallidos).
     - `Cover`: `-1` a *Volley* (ignorado por `Sureshot`).
     - `Loose Formation` (defensor): divide a la mitad `Barrage (X)` entrante (redondeando hacia arriba).
     - **Sin tiradas de moral**: Las heridas causadas por *Volley* **NO provocan *Morale Tests*** (p. 41), salvo regla especial explícita que las fuerce.
     - **Arco de ataque en *Volley***: El selector `Front`/`Flank`/`Rear` permanece activo en *Volley* porque afecta a `Shield`/`Phalanx` (solo frente) y a `Opportunists` (re-roll de fallos contra flanco/retaguardia), pero **no** aplica penalizaciones de moral ni `Support`.
  8. **Tiradas de Defensa (*Defense Roll*, pp. 40, 46, 96–101)**:
     - Usa el mayor valor entre `Defense` efectiva (tras `Cleave`, `Brutal Impact`, `Armor Piercing`, `Hardened`, `Shield`, `Bastion`, `Phalanx`, `Linebreaker`, `Smite`) y `Evasion` efectiva.
     - `Flawless Strikes` / `Precise Shot`: no se puede usar `Defense` contra impactos con `1` natural (sí `Evasion`).
     - `Deadly Blades` / `Deadly Shot`: cada fallo con `6` natural inflige `2` heridas.
     - `Brittle`: en *Clash/Charge*, si el ataque entra por *Flank* convierte `2` éxitos de defensa en fallos; por *Rear*, `4` éxitos.
     - `Tenacious (X)`: convierte `X` fallos de defensa en éxitos.
     - `Untouchable`: re-lanza fallos de defensa con `6` natural.
  9. **Arcos de ataque y Moral (*Resolve*, pp. 46, 60)**:
     - Bonus por tamaño de *stands* del defensor (antes de otros modificadores): `4–6` stands → `+1 Resolve`; `7–9` → `+2`; `10+` → `+3`.
     - `Front`: `Shield` y `Phalanx` activos; *Morale* normal.
     - `Flank`: sin `Shield`/`Phalanx`, sin `Support` enemigo (salvo `Iron Discipline`); defensor **re-lanza *Morale Tests* exitosos**.
     - `Rear`: sin `Shield`/`Phalanx`, sin `Support` enemigo (salvo `Iron Discipline`); defensor **falla automáticamente todos los *Morale Tests*** (salvo `Iron Discipline`, y `Indomitable (X)` sigue convirtiendo `X` fallos en éxitos).
     - `Terrifying (X)`: `-X` a `Resolve` (ignorado por `Fearless` / `Bravery`).
     - `Oblivious`: `1` herida por cada `2` *Morale Tests* fallidos (redondeando hacia arriba).
  10. **Regla de re-lanzamientos**: Ningún dado puede ser re-lanzado más de una vez (las reglas de re-lanzamiento y *Parry* se resuelven antes de contar resultados definitivos).
- **Rationale**: Garantiza fidelidad estricta al reglamento 2026 Post-Adepticon proporcionado por el usuario en lugar de mezclar reglas de versiones anteriores (p. ej., la versión antigua de *Impact* o de *Volley* con moral).
- **Alternatives considered**:
  - *Simplificar reglas de combate (p. ej., ignorar bonus de Resolve por stands o Volley sin Effective Range)*: Rechazado porque produciría discrepancias numéricas importantes respecto al juego real.

## 4. Pipeline de Extracción del Catálogo JSON desde los 11 PDFs Oficiales

- **Decision**: Crear un script reproducible offline (`scripts/extract-catalog.mjs`) ejecutado durante la fase de implementación (no en tiempo de ejecución de la app) que descargue en una carpeta temporal/scratch los 11 PDFs oficiales de facción de 2026 indicados en `spec.md`, extraiga todos los **regimientos y monstruos** (excluyendo `[Character]`s, oficiales y mejoras), normalice sus estadísticas, sus reglas especiales universales y de facción con efecto en combate, y genere el archivo estático `src/data/catalog.json` validado contra `contracts/catalog-schema.json` mediante tests automatizados.
- **Rationale**: La app en local solo consume `src/data/catalog.json` (cero red, cero runtime PDF parsing, carga instantánea). Además, el catálogo queda legible, editable a mano y auditado con un informe de cobertura de reglas especiales (identificando reglas de facción con lógica directa, reglas parametrizables reutilizables mediante efectos declarativos `RuleEffect`, y reglas sin efecto directo en combate marcadas como `nonCombat`).
- **Alternatives considered**:
  - *Parsear los PDFs en el navegador al arrancar*: Lentísimo, frágil y rompe la simplicidad/ejecución offline.
  - *Introducir datos a mano para 11 facciones*: Propenso a errores tipográficos en decenas/cientos de perfiles de unidad.

## 5. Modelo Declarativo de Reglas Especiales (Universales + de Facción)

- **Decision**: Cada `SpecialRule` en `catalog.json` incluirá metadatos legibles (`id`, `name`, `scope`, `source`, `parameterized`, `description`, `affectsCombat`) más un campo `handlerKey` (o arreglo de modificadores declarativos) que enlaza con el registro de reglas del motor (`src/engine/rulesRegistry.ts`). Las reglas de facción que equivalen a combinaciones de modificadores estándar (p. ej., `+1 Clash en Carga`, `re-roll 6s`, `+1 Defense contra Volley`, `Cleave (+1)`) reutilizan exactamente los mismos hooks de fase (`onAttackPool`, `onHitRoll`, `onExtraHits`, `onDefenseSave`, `onMoraleTest`, `onWounds`) sin código duplicado. Las reglas exclusivas de movimiento/escenario/despliegue se conservan en la ficha visual con insignia informativa ("Sin efecto en combate") para transparencia total ante el usuario.
- **Rationale**: Permite cubrir tanto las ~35 reglas universales del capítulo 11 como las reglas específicas de las 11 facciones con un único motor limpio, extensible y 100 % verificable en pruebas unitarias.
- **Alternatives considered**:
  - *Un `if/else` gigante por cada nombre de regla de facción*: Difícil de mantener, propenso a bugs y difícil de probar.

## 6. Distribución Responsive y Sistema de Diseño (Vanilla CSS)

- **Decision**: CSS Grid con `grid-template-areas` en `src/index.css` y tokens de diseño semánticos (tema oscuro elegante inspirado en tableros tácticos de fantasía oscura: fondos pizarra/obsidiana con sutiles gradientes metálicos dorado/bronce para acentos, azul acero para atacante/defensor diferenciados o rojo carmesí vs. azul cobalto, tipografía moderna legible con `tabular-nums` en estadísticas y métricas):
  - Escritorio (`>= 1024px`): `attacker defender` (2 columnas iguales `1fr 1fr`) arriba + `results results` (ancho completo) abajo; barra de configuración táctica compacta y clara integrada de forma natural entre las fichas o en cabecera del panel de resultados.
  - Tablet/móvil (`< 1024px`): columna única apilada `attacker` → `defender` → `results`, sin desplazamiento horizontal desde `360px`.
- **Rationale**: Cumple exactamente `FR-020`, `FR-021`, `SC-006` y la Constitución (*Vanilla CSS*, tokens centralizados, estética premium y micro-animaciones sutiles).

## 7. Compatibilidad de Comandos en Windows

- **Decision**: Documentar y usar `npm.cmd` en ejemplos de PowerShell (o `node` directamente) porque la política de ejecución de PowerShell en el entorno actual bloquea `npm.ps1`.
- **Rationale**: Evita errores de `PSSecurityException` al arrancar o probar el proyecto en local (`SC-007`).
