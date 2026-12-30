# Feature Specification: Calculadora de Daños de Conquest

**Feature Branch**: `001-conquest-damage-calculator`  
**Created**: 2026-12-22  
**Status**: Draft  
**Input**: User description: "vamos a crear una calculadora de daños para el juego de miniaturas conquest, the last argument of kings. En esta calculadora podremos seleccionar la unidad atacante y defensora (filtrando por ejército primero), tamaño de cada unidad, tipo de ataque (mele o distancia), stands en contacto o en rango efectivo dependiendo del tipo de ataque, si se ha cargado o no, si se está inspirado o no, si se está apuntado o no, si el ataque se realiza por el frente, flanco o retaguardia, etc... En la interfaz tendremos tres paneles, uno a la derecha donde mostraremos la información de la unidad atacante, otro a la derecha con la información de la unidad defensora y otro debajo que ocupe todo el ancho con el resultado de la simulación. Para las unidades atacantes y defensoras, debemos ser capaces de, una vez seleccionada, modificar los valores de las estadísticas y añadir o quitar reglas especiales. Estos cambios no tendrán persistencia. La simulación se realizará simulando 10000 iteraciones (este valor será configurable). Se nos mostrará el resultado de la media de las ejecuciones con los siguientes valores: ataques con éxitos medios, heridas por ataques medias, heridas por moral medias, heridas totales medias. Tendremos un botón para hacer la simulación con los datos de las unidades. La interfaz será responsive y siguiendo stándares modernos. La información de los ejercitos, unidades de los ejercitos y estadísticas y reglas especuiales se guardaran, de momento, en un fichero json. La aplicación se debe poder ejecutar en local sin ningún problema."

## Clarifications

### Session 2026-12-22

- Q: ¿Qué versión de las reglas de *Conquest: The Last Argument of Kings* debe modelar la calculadora? → A: Versión 2.0 (el usuario aporta el enlace oficial como fuente de verdad).
- Q: ¿Cómo prefieres validar las reglas exactas de *Conquest TLAOK v2.0*? → A: Opción A — Usar como fuente de verdad el reglamento oficial *Conquest TLAoK Core Rules 2026 Post-Adepticon* (`https://www.para-bellum.com/wp-content/uploads/2026/03/Conquest_TLAoK-CORE-RULES-2026-POST-ADEPTICON.pdf`).
- Q: ¿Qué alcance de reglas especiales quieres soportar en la v1? → A: Opción C — Reglas especiales universales del capítulo 11 del reglamento 2026 más las reglas especiales de facción con efecto en combate procedentes de los 11 documentos oficiales de facción de 2026 aportados por el usuario (*W'adrhun*, *Old Dominion*, *City States*, *Sorcerer Kings*, *Yoroni*, *Weaver Courts*, *Scholae*, *Hundred Kingdoms*, *Spires*, *Dweghom* y *Nords*).
- Q: ¿Qué entradas debe incluir el fichero JSON inicial? → A: Opción A — Todos los regimientos y monstruos de las 11 facciones (excluyendo personajes, oficiales y mejoras de lista en esta v1; el usuario podrá añadir reglas manualmente en la ficha si desea simular sus efectos).
- Q: ¿Cómo debe resolver la calculadora los *Impact Attacks* cuando hay una carga en cuerpo a cuerpo? → A: Opción B — Añadir un selector de fase al cargar (*Impact + Clash* por defecto, solo *Impact* o solo *Clash*), respetando que los *Impact Attacks* no se benefician de reglas exclusivas de *Clash* y que todos los *stands* aportan `Impact (X)`, con un breve desglose *Impact* vs. *Clash* en modo combinado. Además, al marcar *Charge* se activará *Inspired* automáticamente por defecto (pudiendo desmarcarse manualmente).
- Q: ¿Qué información adicional debe mostrar el panel de resultados además de las 4 métricas medias y el desglose *Impact*/*Clash*? → A: Opción B — Mostrar un resumen compacto de valores efectivos de la tirada (*Clash/Volley* efectivo, *Defense/Evasion* efectiva, *Resolve* efectivo), la media de *stands* eliminados y el porcentaje de probabilidad de destruir la unidad defensora completa (sin gráficas de distribución en esta v1).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Selección de unidades y simulación base de daño (Priority: P1)

Como jugador de *Conquest: The Last Argument of Kings*, quiero elegir un ejército y una unidad para el atacante y otro ejército y una unidad para el defensor, pulsar un botón de simulación y obtener al instante los promedios esperados de daño tras ejecutar 10.000 iteraciones.

**Why this priority**: Es el flujo principal y el MVP de la aplicación. Sin la selección de atacante/defensor, la ejecución de la simulación y la visualización de resultados medios, el producto no aporta valor.

**Independent Test**: Se puede probar de forma independiente abriendo la aplicación en local, filtrando por ejército y seleccionando una unidad atacante y una defensora desde el archivo JSON de datos, pulsando el botón de simular y comprobando que el panel inferior muestra valores numéricos coherentes para ataques con éxito medios, heridas por ataques medias, heridas por moral medias y heridas totales medias.

**Acceptance Scenarios**:

1. **Given** la aplicación cargada en local con datos válidos en el archivo JSON, **When** el usuario abre el selector de ejército del atacante o del defensor, **Then** solo se muestran los ejércitos disponibles en el catálogo.
2. **Given** un ejército seleccionado para el atacante, **When** el usuario abre el selector de unidad del atacante, **Then** únicamente se listan las unidades pertenecientes a ese ejército y, al elegir una, se cargan y muestran sus estadísticas y reglas especiales originales.
3. **Given** una unidad atacante y una unidad defensora seleccionadas con configuración por defecto, **When** el usuario pulsa el botón de simular, **Then** el sistema ejecuta 10.000 iteraciones y muestra en el panel inferior: ataques con éxito medios, heridas por ataques medias, heridas por moral medias y heridas totales medias (siendo la media de heridas totales igual a la suma de las medias de heridas por ataques y por moral).
4. **Given** un cambio de ejército cuando ya había una unidad seleccionada en ese panel, **When** el usuario selecciona un nuevo ejército, **Then** la unidad anterior se reemplaza o se limpia para evitar incoherencias entre ejército y unidad.

---

### User Story 2 - Configuración de condiciones y modificadores de combate (Priority: P1)

Como jugador, quiero configurar el contexto táctico del enfrentamiento (tamaño de cada unidad, tipo de ataque cuerpo a cuerpo o a distancia, stands en contacto o en rango efectivo, carga, inspirado, apuntado, arco de ataque por frente/flanco/retaguardia y otros modificadores habituales de combate) para estimar el daño real de una situación concreta de partida.

**Why this priority**: Los resultados de combate en *Conquest* dependen directamente de la posición, la acción realizada y el número de peanas (*stands*) implicadas; sin estos controles la calculadora solo cubriría un caso genérico poco útil.

**Independent Test**: Se puede probar seleccionando dos unidades fijas y variando de forma aislada cada modificador (p. ej., cambiar de frente a retaguardia, activar carga o inspirado, cambiar de cuerpo a cuerpo a distancia y activar apuntado, variar el número de stands en contacto/rango) para verificar que la media de daño cambia en la dirección esperada por las reglas del juego.

**Acceptance Scenarios**:

1. **Given** un ataque configurado como cuerpo a cuerpo (melee), **When** el usuario visualiza los controles de combate, **Then** puede indicar el número de stands en contacto (y, si aplica, stands en soporte), si la unidad ha cargado y si está inspirada; al activar *Carga (Charge)* se marca automáticamente *Inspirado (Inspired)* por defecto (permitiendo desmarcarlo manualmente) y aparece el selector de fase (*Impact + Clash* por defecto, solo *Impact* o solo *Clash*); el control de apuntado se deshabilita o se marca como no aplicable.
2. **Given** un ataque configurado como a distancia (ranged), **When** el usuario visualiza los controles de combate, **Then** puede indicar el número de stands en rango efectivo, si la unidad está apuntando (aimed) y si está inspirada; el control de carga no se aplica a la tirada de disparo (o queda deshabilitado).
3. **Given** un ataque configurado contra una unidad defensora, **When** el usuario cambia el tamaño de la unidad atacante o defensora, **Then** el límite máximo permitido de stands en contacto o en rango efectivo se ajusta automáticamente para no superar el tamaño actual del atacante.
4. **Given** una simulación ejecutada por el frente, **When** el usuario cambia el arco de ataque a flanco o retaguardia y vuelve a simular, **Then** se aplican las penalizaciones defensivas y de moral correspondientes según las reglas de *Conquest* y los resultados reflejan el incremento de daño esperado.

---

### User Story 3 - Edición temporal de estadísticas y reglas especiales (Priority: P2)

Como jugador que prueba escenarios hipotéticos, mejoras de personajes, hechizos o cambios de equilibrio, quiero modificar temporalmente cualquier estadística de combate y añadir o quitar reglas especiales en las unidades seleccionadas sin alterar el archivo base de datos.

**Why this priority**: Permite experimentar rápidamente con bonificadores, reliquias, hechizos o unidades personalizadas sin necesidad de editar manualmente el fichero JSON ni contaminar el catálogo base.

**Independent Test**: Se puede probar seleccionando una unidad, modificando una estadística (p. ej., aumentando Ataques o Reduciendo Defensa), añadiendo una regla especial ofensiva o defensiva, ejecutando la simulación para confirmar su efecto, y luego recargando la página o reseleccionando la unidad para verificar que vuelven los valores originales del JSON.

**Acceptance Scenarios**:

1. **Given** una unidad atacante o defensora seleccionada, **When** el usuario modifica cualquiera de sus estadísticas editables (p. ej., Volley, Clash, Attacks, Wounds, Resolve, Defense, Evasion), **Then** el nuevo valor se refleja en pantalla y se utiliza en la siguiente simulación.
2. **Given** una unidad seleccionada con una lista inicial de reglas especiales, **When** el usuario añade una nueva regla especial desde el catálogo disponible o elimina una regla existente, **Then** el cambio se refleja inmediatamente en la ficha activa de la unidad y se aplica al simular.
3. **Given** modificaciones realizadas sobre las estadísticas o reglas especiales de una unidad, **When** el usuario vuelve a seleccionar esa unidad, cambia de unidad o recarga la aplicación, **Then** los cambios temporales se descartan y se restauran los valores originales del archivo JSON sin persistencia alguna.
4. **Given** una unidad con reglas especiales parametrizables (p. ej., un valor numérico como *Cleave (1)* o *Brutal Impact (2)*), **When** el usuario añade o ajusta la regla, **Then** puede indicar su valor numérico válido antes de ejecutar la simulación.

---

### User Story 4 - Configuración de iteraciones y claridad del resultado (Priority: P2)

Como jugador, quiero ajustar el número de iteraciones de la simulación (con 10.000 como valor por defecto) y ver claramente las cuatro métricas medias de resultado, junto con el contexto usado al lanzar la simulación.

**Why this priority**: Permite equilibrar rapidez y precisión estadística según las necesidades del usuario y evita confusiones cuando se cambian datos antes de pulsar nuevamente el botón de simular.

**Independent Test**: Se puede probar modificando el número de iteraciones (p. ej., a 1.000 o 50.000), ejecutando la simulación y verificando que se completa con éxito, muestra las cuatro métricas medias con precisión decimal legible e indica si los parámetros actuales difieren de la última simulación ejecutada.

**Acceptance Scenarios**:

1. **Given** la aplicación recién abierta, **When** el usuario observa el control de iteraciones, **Then** el valor por defecto es `10.000`.
2. **Given** un valor entero positivo válido introducido en el campo de iteraciones, **When** el usuario pulsa el botón de simular, **Then** el sistema ejecuta exactamente ese número de iteraciones y actualiza las cuatro métricas medias mostradas.
3. **Given** un resultado de simulación ya visible, **When** el usuario modifica estadísticas, reglas o condiciones de combate sin volver a pulsar el botón de simular, **Then** el panel de resultados indica visualmente que los resultados corresponden a la simulación anterior (resultados desactualizados) hasta que se pulse de nuevo el botón de simular.

---

### User Story 5 - Distribución de tres paneles responsive y restauración rápida (Priority: P3)

Como jugador que usa la calculadora tanto en ordenador como en tablet o móvil, quiero una interfaz moderna y adaptativa con el panel de atacante a la izquierda, el panel de defensor a la derecha y el panel de resultados a todo lo ancho debajo en pantallas amplias, además de una opción rápida para restablecer los valores originales de una unidad editada.

**Why this priority**: Mejora notablemente la comodidad de uso en mesa (móvil/tablet) y en escritorio (tres paneles simultáneos), y hace más ágil volver a la configuración base tras experimentar con cambios temporales.

**Independent Test**: Se puede probar redimensionando la ventana entre escritorio, tablet y móvil verificando que los paneles se reorganizan sin desbordamientos horizontales ni pérdida de controles, y comprobando que la acción de restaurar unidad revierte estadísticas y reglas a los valores originales del JSON.

**Acceptance Scenarios**:

1. **Given** una pantalla de escritorio (ancho amplio), **When** el usuario abre la aplicación, **Then** visualiza el panel de la unidad atacante en la columna izquierda, el panel de la unidad defensora en la columna derecha y el panel de resultados ocupando todo el ancho debajo de ambos.
2. **Given** una pantalla estrecha (móvil o tablet vertical), **When** el usuario abre la aplicación, **Then** los paneles se apilan verticalmente en orden lógico (atacante, defensor y resultados) manteniendo legibilidad y controles accesibles mediante tacto sin desplazamiento horizontal.
3. **Given** una unidad con estadísticas o reglas modificadas temporalmente, **When** el usuario pulsa la opción de restaurar valores originales de esa unidad, **Then** solo ese panel recupera las estadísticas y reglas especiales exactas definidas en el archivo JSON.

---

### Edge Cases

- **Simulación sin unidades seleccionadas**: Si falta el atacante o el defensor (o ambos), el botón de simular debe permanecer deshabilitado o mostrar un aviso claro indicando qué falta seleccionar.
- **0 stands en contacto o en rango efectivo**: Si el usuario establece `0` stands participantes, la simulación no debe fallar; debe devolver `0` en ataques con éxito medios, heridas por ataques medias, heridas por moral medias y heridas totales medias.
- **Tamaño de unidad inferior al número de stands participantes**: Si el usuario reduce el tamaño de la unidad atacante por debajo de los stands en contacto/rango efectivo configurados, el sistema debe ajustar automáticamente el valor de stands participantes al nuevo máximo permitido.
- **Número de iteraciones inválido o extremo**: Si el campo de iteraciones está vacío, es `0`, negativo, no numérico o supera un límite razonable definido para mantener buena respuesta local (máximo `500.000` iteraciones), el sistema debe impedir valores inválidos y mostrar validación clara sin bloquear la interfaz.
- **Estadísticas editadas en valores límite**: Si el usuario introduce `0` ataques, valores de Clash/Volley/Defense/Evasion/Resolve en extremos (`0` o `6+`), o heridas máximas mínimas (`1`), la simulación debe respetar las reglas base de *Conquest* (sin divisiones por cero, valores negativos ni resultados `NaN`).
- **Reglas especiales duplicadas o incompatibles**: No se debe permitir añadir la misma regla especial dos veces a la misma unidad (o, si es parametrizable, se actualizará su valor numérico). Las reglas exclusivas de distancia no alterarán un ataque cuerpo a cuerpo y viceversa.
- **Modificadores incompatibles con el tipo de ataque**: Al cambiar entre cuerpo a cuerpo y a distancia, los modificadores que no apliquen al nuevo tipo de ataque deben deshabilitarse/ignorarse en el cálculo para evitar resultados engañosos (p. ej., *Apuntado* no se aplica en cuerpo a cuerpo; *Carga* no se aplica a disparos).
- **Flanco/Retaguardia en ataques a distancia**: Si el usuario selecciona flanco o retaguardia en un ataque a distancia, debe aplicarse únicamente la parte que corresponda según las reglas vigentes (o restringirse/explicarse claramente en la interfaz).
- **Carga de datos JSON vacía o con errores**: Si el archivo JSON no puede cargarse o contiene datos incompletos, la aplicación debe mostrar un estado de error comprensible en lugar de una pantalla en blanco.
- **Ejército sin unidades**: Si un ejército del catálogo no tiene unidades definidas, el selector de unidad debe mostrar un mensaje indicando que no hay unidades disponibles y no permitir simular con ese lado vacío.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema MUST cargar los datos de ejércitos, unidades, sus estadísticas, sus reglas especiales iniciales y el catálogo de reglas especiales desde un fichero JSON local, sin requerir servidor externo ni base de datos.
- **FR-002**: El sistema MUST permitir ejecutar la aplicación íntegramente en entorno local sin dependencias de servicios en la nube ni autenticación de usuario.
- **FR-003**: El panel de la unidad atacante y el panel de la unidad defensora MUST permitir filtrar las unidades seleccionables eligiendo primero el ejército correspondiente.
- **FR-004**: Al seleccionar una unidad atacante o defensora, el sistema MUST mostrar su nombre, ejército, tipo/clase de unidad (si está definido), tamaño inicial de la unidad, estadísticas de combate y reglas especiales asociadas.
- **FR-005**: El sistema MUST permitir configurar el tamaño actual (número de stands) tanto de la unidad atacante como de la unidad defensora.
- **FR-006**: El sistema MUST permitir seleccionar el tipo de ataque: cuerpo a cuerpo (*melee* / *Clash*) o a distancia (*ranged* / *Volley*).
- **FR-007**: El sistema MUST permitir configurar el número de stands en contacto (para cuerpo a cuerpo, contemplando además stands de apoyo si aplica) o el número de stands en rango efectivo (para ataques a distancia), limitando dicho valor al tamaño actual de la unidad atacante.
- **FR-008**: El sistema MUST permitir configurar las condiciones tácticas del enfrentamiento:
  - Si la unidad atacante ha cargado o no (*Charge*). Al activar *Charge* en cuerpo a cuerpo, el sistema MUST marcar automáticamente *Inspired* por defecto (permitiendo al usuario desmarcarlo manualmente) y ofrecer un selector de fase de carga: *Impact + Clash* (por defecto), solo *Impact* o solo *Clash*.
  - Si la unidad atacante está inspirada o no (*Inspired*).
  - Si la unidad atacante está apuntando o no (*Aimed*).
  - El arco de ataque respecto a la unidad defensora: frente (*Front*), flanco (*Flank*) o retaguardia (*Rear*).
  - Modificadores situacionales adicionales habituales de *Conquest* aplicables al cálculo (como stands dentro de rango efectivo `< ½` del alcance en distancia según *Core Rules 2026*, e indicadores de soporte en cuerpo a cuerpo cuando correspondan).
- **FR-009**: El sistema MUST deshabilitar o ignorar claramente los modificadores tácticos que no sean aplicables al tipo de ataque seleccionado (por ejemplo, *Apuntado* solo aplica a distancia y *Carga* solo aplica a cuerpo a cuerpo).
- **FR-010**: El sistema MUST permitir modificar temporalmente los valores de las estadísticas de combate de la unidad atacante y de la unidad defensora una vez seleccionadas (incluyendo *March*, *Volley*, *Clash*, *Attacks*, *Wounds*, *Resolve*, *Defense* y *Evasion*; el valor de *Impact Attacks* se gestiona como regla parametrizable `Impact (X)` en el editor de reglas especiales, conforme a las reglas oficiales 2026).
- **FR-011**: El sistema MUST permitir añadir reglas especiales desde el catálogo de reglas especiales del JSON y quitar reglas especiales activas tanto en la unidad atacante como en la unidad defensora (incluyendo la edición del valor numérico `X` en reglas parametrizables como *Cleave (X)* o *Brutal Impact (X)*).
- **FR-012**: Ninguna modificación temporal realizada sobre estadísticas o reglas especiales desde la interfaz MUST persistir entre recargas de la aplicación, cambios de unidad ni sobrescribir el fichero JSON de origen.
- **FR-013**: El sistema MUST ofrecer una acción para restaurar los valores y reglas especiales originales de la unidad atacante y/o defensora según el fichero JSON.
- **FR-014**: El sistema MUST permitir configurar el número de iteraciones de la simulación mediante un campo numérico entero positivo, con valor por defecto de `10000`.
- **FR-015**: El sistema MUST validar el número de iteraciones para impedir valores no numéricos, vacíos, menores o iguales a cero o superiores al límite máximo seguro soportado en local (`500.000`), informando al usuario en caso de error.
- **FR-016**: El sistema MUST incluir un botón explícito para ejecutar la simulación con los datos y modificadores actuales de las unidades seleccionadas.
- **FR-017**: Al ejecutarse la simulación, el sistema MUST resolver iterativamente la secuencia de combate de *Conquest: The Last Argument of Kings* **versión 2.0** (generación de dados de ataque, impactos con éxito, tiradas de salvación por Defensa o Evasión, heridas por ataques, tiradas de moral/*Resolve*, heridas por moral y heridas totales), aplicando los modificadores de combate y las reglas especiales activas de ambas unidades.
- **FR-018**: El panel de resultados MUST mostrar, con formato numérico claro y legible (p. ej., dos decimales), la media entre todas las iteraciones ejecutadas para:
  - Ataques con éxito medios (*Average Successful Hits*).
  - Heridas por ataques medias (*Average Attack Wounds*).
  - Heridas por moral medias (*Average Morale Wounds*).
  - Heridas totales medias (*Average Total Wounds*).
  Además, MUST mostrar:
  - El desglose medio entre la fase de *Impact* y la fase de *Clash* cuando la simulación se ejecute en modo combinado *Impact + Clash*.
  - Un resumen compacto de los valores efectivos aplicados en la tirada (*Clash* o *Volley* efectivo, *Defense* o *Evasion* efectiva y *Resolve* efectivo).
  - La media de *stands* eliminados y el porcentaje de probabilidad de destruir la unidad defensora completa (según el tamaño y las heridas por *stand* del defensor).
- **FR-019**: El sistema MUST indicar visualmente cuando los resultados mostrados han quedado desactualizados debido a cambios posteriores en unidades, estadísticas, reglas, modificadores o número de iteraciones sin haber vuelto a pulsar el botón de simular.
- **FR-020**: En pantallas de escritorio/anchas, la interfaz MUST organizarse en tres paneles claramente diferenciados: panel de la unidad atacante a la izquierda, panel de la unidad defensora a la derecha y panel de resultados ocupando todo el ancho debajo de ambos.
- **FR-021**: La interfaz MUST ser *responsive* y seguir estándares modernos de usabilidad, accesibilidad básica (etiquetas claras, navegación por teclado y contraste legible) y estética visual consistente en escritorio, tablet y móvil.
- **FR-022**: El sistema MUST mostrar mensajes claros de validación o error si el archivo JSON no puede cargarse, está vacío o carece de unidades para una facción seleccionada.

### Key Entities

- **Ejército / Facción (`Faction`)**: Representa una facción de *Conquest* disponible en el catálogo. Atributos clave: identificador único, nombre y opcionalmente descripción o color/emblema identificativo.
- **Unidad (`Unit`)**: Representa un regimiento o unidad perteneciente a una facción. Atributos clave: identificador único, nombre, referencia a su facción, clase/tipo (infantería, caballería, bruto, monstruo), tamaño por defecto/mínimo/máximo en *stands*, miniaturas por *stand* (cuando aplique), estadísticas base y lista de reglas especiales base.
- **Estadísticas de Unidad (`UnitStats`)**: Conjunto de atributos de combate de una unidad en un estado dado (base o editado temporalmente): *March (M)*, *Volley (V)*, *Clash (C)*, *Attacks (A)*, *Wounds (W)*, *Resolve (R)*, *Defense (D)*, *Evasion (E)* (opcional si la unidad no tiene valor de evasión).
- **Regla Especial (`SpecialRule`)**: Representa una regla especial aplicable a ataque, defensa, moral o movimiento/carga. Atributos clave: identificador único, nombre, descripción breve del efecto en el cálculo, categoría (ofensiva, defensiva, moral, distancia, cuerpo a cuerpo, general) y si admite un parámetro numérico (`value`, como `X` en *Cleave (X)*).
- **Configuración de Combate (`CombatConfiguration`)**: Estado activo de la simulación para un enfrentamiento: atacante configurado (unidad base + overrides temporales + tamaño), defensor configurado (unidad base + overrides temporales + tamaño), tipo de ataque (cuerpo a cuerpo o distancia), stands participantes (y de apoyo si aplica), indicadores de carga, inspirado, apuntado, arco de ataque (frente/flanco/retaguardia), modificadores situacionales extra y número de iteraciones.
- **Resultado de Simulación (`SimulationResult`)**: Salida agregada de la ejecución de `N` iteraciones: iteraciones ejecutadas, media de ataques con éxito, media de heridas por ataques, media de heridas por moral, media de heridas totales, media de *stands* eliminados, probabilidad (%) de aniquilación completa del defensor, resumen de estadísticas efectivas aplicadas (*Clash/Volley*, *Defense/Evasion*, *Resolve*), desglose opcional *Impact* vs. *Clash* y marca de vigencia respecto a la configuración actual.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un usuario puede seleccionar ejército y unidad atacante y defensora, ajustar modificadores básicos y ejecutar una simulación de 10.000 iteraciones en menos de 60 segundos en su primer uso.
- **SC-002**: Una simulación de 10.000 iteraciones entre dos unidades estándar devuelve los resultados medios en menos de 1 segundo en un ordenador personal estándar, manteniendo la interfaz interactiva.
- **SC-003**: El 100% de las estadísticas modificadas temporalmente y de las reglas especiales añadidas o eliminadas se descartan al recargar la aplicación o al restaurar/cambiar de unidad, sin alterar el fichero JSON base.
- **SC-004**: Las medias obtenidas por simulación coinciden con la esperanza matemática teórica de un escenario base (sin reglas especiales aleatorias complejas) dentro de un margen de error estadístico razonable (por ejemplo, ±0,10 heridas o ±1% con 10.000 iteraciones en escenarios verificables manualmente).
- **SC-005**: La suma de "Heridas por ataques medias" y "Heridas por moral medias" coincide con "Heridas totales medias" (permitiendo únicamente la tolerancia de redondeo visual de hasta 0,01).
- **SC-006**: La interfaz es completamente usable sin desplazamiento horizontal ni solapamiento de controles en resoluciones desde 360 px de ancho (móvil) hasta pantallas de escritorio de 1920 px o superiores.
- **SC-007**: El proyecto puede iniciarse y utilizarse íntegramente en local con un único flujo de arranque documentado, sin requerir servicios externos, cuentas ni conexión a internet tras su instalación.

## Assumptions

- **Aclaración del diseño de paneles**: En la descripción original se indicó "uno a la derecha... otro a la derecha... y otro debajo". Se asume que se trata de una errata tipográfica y que la distribución deseada en pantallas anchas es: **panel de la unidad atacante a la izquierda**, **panel de la unidad defensora a la derecha** y **panel de resultados ocupando todo el ancho en la parte inferior**.
- **Reglas base de *Conquest: The Last Argument of Kings* (v2.0 — Core Rules 2026 Post-Adepticon)**: El motor de simulación implementará específicamente las reglas oficiales contenidas en *Conquest TLAoK Core Rules 2026 Post-Adepticon* (`https://www.para-bellum.com/wp-content/uploads/2026/03/Conquest_TLAoK-CORE-RULES-2026-POST-ADEPTICON.pdf`). Cualquier interacción exacta de combate (dados, *1/6* automáticos, *Charge*, *Impact*, *Inspired*, *Aimed*, *Support*, *Flank/Rear*, *Defense/Evasion*, *Resolve* y reglas especiales) se contrastará directamente contra dicho documento durante el diseño e implementación.
- **Alcance de reglas especiales y catálogo en JSON**: El catálogo de datos JSON y el motor de simulación tomarán como referencia las reglas universales del capítulo 11 del *Core Rules 2026 Post-Adepticon* y los 11 documentos oficiales de facción de 2026 proporcionados por el usuario:
  - *W'adrhun*: `https://www.para-bellum.com/wp-content/uploads/2026/03/W_adrhun-TLAOK-2026-POST-ADEPTICON.pdf`
  - *Old Dominion*: `https://www.para-bellum.com/wp-content/uploads/2026/09/Old-Dominion-TLAOK-2026-TAINTED-EARTH-UPDATE.pdf`
  - *City States*: `https://www.para-bellum.com/wp-content/uploads/2026/11/CITY-STATES-TLAOK-2026-November-Wording-Update-26th.pdf`
  - *Sorcerer Kings*: `https://www.para-bellum.com/wp-content/uploads/2026/09/Sorcerer-Kings-TLAOK-2026-TAINTED-EARTH-UPDATE.pdf`
  - *Yoroni*: `https://www.para-bellum.com/wp-content/uploads/2026/06/Yoroni-TLAOK-2026-Wave-and-Thunder-Update.pdf`
  - *Weaver Courts*: `https://www.para-bellum.com/wp-content/uploads/2026/05/WEAVER-COURTS-TLAOK-2026-APRIL-UPDATE-Wording-Adjustment-May-13.pdf`
  - *Scholae*: `https://www.para-bellum.com/wp-content/uploads/2026/11/SCHOLAE-TLAOK-2026-November-26th.pdf`
  - *Hundred Kingdoms*: `https://www.para-bellum.com/wp-content/uploads/2026/08/HUNDRED-KINGDOMS-TLAOK-THE-ORDERS-UPDATE.pdf`
  - *Spires*: `https://www.para-bellum.com/wp-content/uploads/2026/06/Spires-TLAOK-2026-Wave-and-Thunder-Update.pdf`
  - *Dweghom*: `https://www.para-bellum.com/wp-content/uploads/2026/11/DWEGHOM-TLAOK-November-10th-2026.pdf`
  - *Nords*: `https://www.para-bellum.com/wp-content/uploads/2026/04/NORDS-TLAOK-2026-POST-ADEPTICON-UPDATE-April-17th-typo-fix.pdf`
  El fichero JSON inicial incluirá **todos los regimientos y monstruos** de las 11 facciones (excluyendo personajes, oficiales y mejoras de lista en esta v1; cualquier efecto de personaje/oficial podrá emularse temporalmente editando estadísticas o añadiendo reglas especiales en el panel de la unidad). Aquellas reglas de facción sin efecto matemático directo en la resolución de combate (p. ej., movimiento, despliegue, objetivos o puntuación) no alterarán la simulación. Las reglas especiales de facción cuya activación dependa de condiciones externas no modeladas en los controles de combate (p. ej., terreno, *Draw Events*, personajes adjuntos o usos únicos por partida) se marcarán con `affectsCombat: false` e insignia informativa en la ficha, pudiendo emular su efecto manualmente mediante la edición temporal de estadísticas o añadiendo la regla universal equivalente.
- **Efecto de modificadores tácticos estándar**:
  - *Carga (Charge)*: Aplica en cuerpo a cuerpo; al activarla se marca *Inspired* por defecto (desmarcable manualmente) y permite resolver *Impact + Clash* (por defecto), solo *Impact* o solo *Clash* siguiendo la p. 36 de *Core Rules 2026* (los *Impact Attacks* los aportan también los *stands* no trabados y no se benefician de reglas exclusivas de *Clash*).
  - *Inspirado (Inspired)*: Aplica la bonificación de habilidad correspondiente (habitualmente `+1` a *Clash* en cuerpo a cuerpo según las reglas de *Conquest*, salvo reglas específicas de la unidad).
  - *Apuntado (Aimed)*: Aplica únicamente en ataques a distancia (bonificación de `+1` a *Volley* cuando proceda).
  - *Arco de ataque (Front / Flank / Rear)*: Frente sin penalización extra; flanco y retaguardia aplican las penalizaciones defensivas/de escudo y de moral (*Resolve*) correspondientes al juego (y restringen reglas frontales como *Shield* cuando aplique).
  - Los controles adicionales ("etc.") se acotan a modificadores contextuales estándar de *Conquest* (por ejemplo, stands de soporte en cuerpo a cuerpo, alcance efectivo/largo y cobertura/obstrucción en distancia) para mantener la interfaz clara y manejable.
- **Separación de persistencia**: "Sin persistencia" aplica estrictamente a las ediciones de estadísticas y reglas especiales realizadas durante la sesión. El fichero JSON funciona únicamente como fuente de datos de solo lectura en tiempo de ejecución.
- **Ejecución local y datos**: No se requiere inicio de sesión, perfiles de usuario, historial guardado ni sincronización remota en esta versión.
- **Idioma de la interfaz**: La interfaz y las etiquetas principales estarán en español, manteniendo opcionalmente los términos oficiales en inglés de *Conquest* entre paréntesis o como referencia donde ayude a los jugadores (p. ej., *Clash*, *Volley*, *Resolve*, *Cleave*).
- **Formato de datos**: El usuario especificó explícitamente un fichero JSON para almacenar ejércitos, unidades, estadísticas y reglas especiales como solución inicial; futuras ampliaciones a otros orígenes de datos quedan fuera de alcance de esta versión.
- **Métricas adicionales fuera del MVP**: Las gráficas de distribución de probabilidad de daño y las comparativas entre múltiples simulaciones simultáneas no forman parte de los requisitos obligatorios de esta v1 (podrán valorarse en iteraciones posteriores).
