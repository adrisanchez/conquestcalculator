# Quickstart: Calculadora de Daños de Conquest

**Feature**: `001-conquest-damage-calculator`

## Requisitos previos

- **Node.js** `20+` (verificado en el entorno: `v26.13.0`)
- **npm** (en Windows PowerShell con política de ejecución restringida, usar `npm.cmd`)

## Puesta en marcha local

```powershell
# 1. Instalar dependencias
npm.cmd install

# 2. Iniciar el servidor de desarrollo local (Vite)
npm.cmd run dev

# 3. Abrir en el navegador la URL mostrada en consola (habitualmente http://localhost:5173)
```

## Regenerar el catálogo JSON oficial (opcional / mantenimiento)

```powershell
# Descarga los 11 PDFs oficiales de 2026 a un directorio temporal y regenera src/data/catalog.json
node scripts/extract-catalog.mjs
```

> La aplicación **no** necesita conexión a internet ni ejecutar este script para arrancar en local: `src/data/catalog.json` viene listo y versionado en el repositorio.

## Verificación y pruebas

```powershell
# Ejecutar tests unitarios e integración (Vitest)
npm.cmd run test

# Comprobar tipos TypeScript y build de producción
npm.cmd run build

# Comprobar lint y formato
npm.cmd run lint
```

## Validación manual rápida de flujos clave

1. **Selección y simulación base**: Elegir facción y unidad atacante (izquierda) y defensora (derecha), dejar `10000` iteraciones y pulsar **Simular**. Verificar que aparecen las 4 medias principales, *stands* eliminados, % de aniquilación y resumen de valores efectivos.
2. **Carga e *Impact/Clash***: En modo cuerpo a cuerpo, marcar **Carga (*Charge*)** → comprobar que **Inspirado (*Inspired*)** se marca automáticamente y se puede desmarcar. Probar las fases *Impact + Clash* (con desglose), solo *Impact* y solo *Clash*.
3. **Distancia y *Effective Range***: Cambiar a **A distancia (*Ranged*)** → comprobar que *Carga* se deshabilita y *Apuntado (*Aimed*)* se habilita; ajustar *stands* en rango efectivo (`< ½` alcance) y comprobar que las heridas por moral son `0.00` (salvo regla especial que fuerce moral).
4. **Edición sin persistencia y restauración**: Cambiar una estadística (p. ej., `Attacks` o `Defense`) o añadir/quitar una regla especial (p. ej., `Cleave (2)`), verificar que aparece el aviso de **resultados desactualizados**, volver a simular, comprobar el cambio, y luego pulsar **Restaurar original** o recargar la página para confirmar que vuelven los valores del JSON.
5. **Responsive**: Probar anchos `360px`, `768px`, `1024px` y `1920px` verificando que no hay scroll horizontal ni controles solapados.
