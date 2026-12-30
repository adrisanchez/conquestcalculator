# Conquest: The Last Argument of Kings — Calculadora de Daños (2026)

Aplicación web local (SPA) para simular el daño medio esperado en combates de *Conquest: The Last Argument of Kings* **versión 2.0** (*Core Rules 2026 Post-Adepticon*) mediante simulación Monte Carlo configurable (`10.000` iteraciones por defecto, rango `1..500.000`).

## Características principales

- **Tres paneles responsive**: atacante (izquierda), defensor (derecha) y resultados (ancho completo debajo), con barra de condiciones de combate. Adaptado desde móvil (`360px`) hasta escritorio (`1920px+`).
- **11 facciones oficiales de 2026** en un fichero local `src/data/catalog.json` (regimientos y monstruos, sin personajes/oficiales/mejoras): *Hundred Kingdoms*, *Spires*, *Dweghom*, *Nords*, *W'adrhun*, *Old Dominion*, *City States*, *Sorcerer Kings*, *Yoroni*, *Weaver Courts* y *Scholae*.
- **Reglas oficiales *Core Rules 2026 Post-Adepticon***:
  - Excepción de `1` natural en *Defense Roll* cuando *Defense = 0* y *Evasion = 0* (p. 40).
  - *Inspired* aplicado después de otros modificadores de *Clash* (`5+` → re-roll de `6`s), no afecta a *Impact Attacks*.
  - *Carga (`Charge`)* marca *Inspired* automáticamente por defecto (desmarcable) y permite elegir fase: *Impact + Clash* (con desglose), solo *Impact* o solo *Clash*.
  - *Disparo (`Volley`)*: `+1 Barrage` en rango efectivo (`< ½` alcance), sin tiradas de moral (p. 41).
  - Bonus de *Resolve* por número de *stands* (`4–6`: `+1`, `7–9`: `+2`, `10+`: `+3`, ignorado si *Broken*).
  - Arcos de ataque (*Front*, *Flank*, *Rear*) y apilamiento `Rule (X)` / `Rule (+X)` (p. 96).
- **Edición temporal sin persistencia**: modifica estadísticas y añade/quita/parametriza reglas especiales en memoria; botón **Restaurar original** por panel.
- **Métricas de resultado**: ataques con éxito medios, heridas por ataques medias, heridas por moral medias, heridas totales medias, *stands* eliminados medios, `%` de aniquilación, desglose *Impact*/*Clash*, resumen de valores efectivos e indicador de resultados desactualizados.

## Puesta en marcha local

> En Windows PowerShell con política de ejecución restringida, usa `npm.cmd`.

```powershell
npm.cmd install
npm.cmd run dev
```

Abre la URL local indicada por Vite (habitualmente `http://localhost:5173`).

## Pruebas, lint y build

```powershell
npm.cmd run test
npm.cmd run lint
npm.cmd run build
```

## Regenerar el catálogo JSON (opcional / offline)

```powershell
npm.cmd run extract:catalog
```

Descarga los 11 PDFs oficiales de Para Bellum de 2026 a una carpeta temporal, regenera `src/data/catalog.json` y emite el informe de cobertura en `specs/001-conquest-damage-calculator/catalog-coverage.md`. La aplicación en local no requiere conexión a internet ni ejecutar este script.

Más detalles en [quickstart.md](specs/001-conquest-damage-calculator/quickstart.md).
