# Handoff — Plan de mejoras de consola (GORU)

## 0. Estado del repo

- Working dir: `C:\Users\Daniel\OneDrive\Escritorio\goru proyecto\GORU-PROYECTOS`.
- `master` limpio y alineado con `origin/master` en `163e660`.
- No hay commits nuevos. **No commitear ni pushear** salvo pedido explícito.
- Fuente de los avisos: `c:\Users\Daniel\OneDrive\Escritorio\warning y errores en consola.txt`.
- Documento para cliente ya generado: `C:\Users\Daniel\OneDrive\Escritorio\Plan de mejoras GORU.docx`.
- Este handoff es solo para el front (`front/src/**`). El API no aparece en el log.

## 1. Reglas duras

- UI y mensajes en español.
- React 16 es el objetivo declarado; `front/package.json` hoy dice `react ^17.0.2`. No resolver eso en este cambio.
- En front se permite `?.` / `??`. En `api/**` está prohibido; no tocar API aquí.
- React-Bootstrap v1: usar `variant`, nunca `bg=`.
- **No agregar comentarios** al código.
- No ejecutar SQL; los scripts de interesados/estimaciones no están en el remoto y quedan fuera de alcance.
- No recompilar `front/build` a mano.

## 2. Objetivo

Eliminar errores y warnings de consola siguiendo este orden:

1. **P0 — Fallos funcionales y ruido visible.** 7 cambios pequeños.
2. **P1 — Hooks y actualización de datos.** Evita totales/resúmenes desactualizados.
3. **P2 — Calidad de código.** Limpieza, comparaciones y operadores.
4. **P3 — Dependencias externas.** Requiere decisión previa de versión base.

Criterio de aceptación: `npx eslint src --ext .js` desde `front/` sin errores (warnings reducidos al máximo) y sin nuevos warnings de runtime al abrir Proyecto → ToDo/Kanban/Gantt/Pizarra.

---

## 3. P0 — Correcciones funcionales (hacer primero)

### 3.1 `front/src/components/inputList/InputTextList.js:23`

Aviso: `'currentListNames' is constant  no-const-assign`.

`currentListNames` ya siempre es array por el ternario de las líneas 13–17. Eliminar la línea:

```js
if (!currentListNames) currentListNames = [];
```

No cambiar nada más en `handleSubmit`.

### 3.2 `front/src/reducers/batch.js:224`

Aviso: `Duplicate case label`.

Hay dos `case types.CLOSE_BATCH_SUCCESS:`:

- L218–222: devuelve `closed: true`.
- L224–228: devuelve `closed: false` (inalcanzable).

Eliminar el segundo bloque (L224–228) y conservar el primero.

Además, en el mismo archivo corregir `rest-spread-spacing` en L276, L281 y L287:

```js
... state   ->   ...state
```

### 3.3 `front/src/reducers/rolProyecto.js:149`

Aviso: `Duplicate case label`.

Hay dos `case types.ASSIGN_ROL_SUCCESS:`:

- L114–115: `return { ...state, isSavingRol: false };`
- L149–150: lo mismo, con comentario.

Eliminar el segundo bloque (L149–150) y conservar L114–115.

### 3.4 `front/src/components/kanban/Kanban.js:242`

Aviso runtime: `React does not recognize the clasNamesName prop`.

Cambiar:

```jsx
<Col key={column.id} clasNamesName="p-2">
```

por:

```jsx
<Col key={column.id} className="p-2">
```

### 3.5 `front/src/components/todoList/TodoListForm.js:124`

Aviso runtime: `SingleDatePicker: unknown props found: style`.

Eliminar esta prop del `<SingleDatePicker>`:

```jsx
style={{ fontFamily: 'Open Sans, sans-serif' }}
```

El estilo debe venir del CSS del contenedor, no de esa prop.

### 3.6 `front/src/components/GanttChart/GanttChart.js`

Hacer 4 cosas:

1. Eliminar `console.log(tasks);` en L30.
2. Eliminar `const [editingId, setEditingId] = useState(null);` en L34 (no se usa en ningún otro lado).
3. Envolver `tasks` en `useMemo` (ya importado en L1):

```js
const tasks = useMemo(() => {
    if (Array.isArray(rawTasks)) return rawTasks;
    if (rawTasks && Array.isArray(rawTasks.tasks)) return rawTasks.tasks;
    return [];
}, [rawTasks]);
```

Esto apaga los 3 avisos de las líneas 396, 408 y 834.

4. Corregir operadores mezclados en L64:

```js
const found = integrantes.find((x) => String(x.usuario_id || x.id || x.Usuario && x.Usuario.id) === String(id));
```

por:

```js
const found = integrantes.find((x) => String(x.usuario_id || x.id || (x.Usuario && x.Usuario.id)) === String(id));
```

### 3.7 Pestaña Aprobaciones: parpadea y se mueve mientras se trabaja

Reporte del usuario: *"revisar la pestaña de aprobación por pestañea y se mueve mientras estoy trabajando"*.

Causa: `AprobacionesList` refresca cada 10 s y también al `focus` / `visibilitychange` (L21–52). Cada refresh despacha `GET_SOLICITUDES_REQUEST`, y el reducer pone `isLoading: true` (L52–56). El render reemplaza la lista por un spinner con `py-5` (L187–192) y luego remonta el listado (L208+): eso produce el parpadeo y el salto de scroll. El saga encadena 3 refreshes tras votar (L82–86) y el componente agrega 2 más (L67–70), agravando el efecto.

Fix en 4 archivos:

1. `front/src/reducers/aprobaciones.js`
   - Action creator L27:

```js
getSolicitudes: (proyectoId, background = false) => ({ type: types.GET_SOLICITUDES_REQUEST, proyectoId, background }),
```

   - Separar el caso del reducer (L52–56). Los otros `REQUEST` se dejan igual; `GET_SOLICITUDES_REQUEST` queda así:

```js
case types.GET_SOLICITUDES_REQUEST:
    return action.background ? state : { ...state, solicitudesLoading: true, error: null };
```

2. `front/src/components/aprobaciones/AprobacionesList.js`
   - L24–26:

```js
const cargar = (background = false) => dispatch(aprobacionActions.getSolicitudes(proyectoId, background));
```

   - L28: `cargar();` (primer acceso, con spinner).
   - L30: `const interval = setInterval(() => cargar(true), 10000);`
   - L32–41: `onFocus` y `onVisibilityChange` llaman `cargar(true)`.
   - L67 y L69: pasar `true` también a los dos refreshes posteriores al voto.

3. `front/src/sagas/aprobaciones.js`
   - L47, L82, L84, L86: agregar `background: true` a los `GET_SOLICITUDES_REQUEST` internos:

```js
yield put({ type: types.GET_SOLICITUDES_REQUEST, proyectoId: action.proyectoId, background: true });
```

   - Conservar los `delay` existentes; ahora ya no encienden el spinner.

4. Opcional pero recomendado en `AprobacionesList.js`: envolver el bloque L208–209 en `<div style={{ minHeight: 320 }}>` para que el estado vacío o el primer spinner no desplacen el scroll.

Resultado esperado: la lista se actualiza en segundo plano sin desmontarse; el spinner solo aparece en el primer acceso; se conservan el scroll y los expandidos (`expandedIds`).

**Ajuste final (2026-11-29):** el usuario volvió a reportar parpadeo. La causa restante era que `isLoading` era un único flag compartido: `GET_CANDIDATOS_REQUEST`, `SOLICITAR_APROBACION_REQUEST` y `VOTAR_APROBACION_REQUEST` lo ponían en `true` y `AprobacionesList` ocultaba toda la lista para mostrar el spinner. Se agregó `solicitudesLoading` (selector `getSolicitudesLoading`) exclusivo para `GET_SOLICITUDES_REQUEST`, y la lista lo usa en lugar de `isLoading`; los modales siguen usando `isLoading`. También se eliminó el `getSolicitudes` redundante de `ProyectoDetail.js:495` (la lista ya lo hace al montarse) y los 3 refreshes extra del componente tras votar (la saga ya refresca en background). Con esto, abrir la modal de nueva solicitud o votar ya no reemplaza la lista por el spinner.

---

## 4. P1 — Hooks y actualización de datos

### 4.1 Callbacks `onPerformanceChange` / `onSummaryChange`

En `ProyectoDetail.js` se pasan directo los setters `setDesempenoValue`, `setPorcentajeCompletado` y `setRiesgoPromedio` (L2702–2950). Los setters de React son estables: **no hace falta envolverlos en `useCallback` en el padre**. Solo agrégalos al array de dependencias de los efectos hijos.

Agregar a los arrays de dependencias:

| Archivo | Línea | Dependencias a agregar |
|---|---|---|
| `front/src/components/inputList/InputAlcanceList.js` | 69 | `onPerformanceChange, onSummaryChange` |
| `front/src/components/inputList/InputBeneficiosList.js` | 67 | `onPerformanceChange, onSummaryChange` |
| `front/src/components/inputList/InputCostosList.js` | 97 | `onPerformanceChange, onSummaryChange` |
| `front/src/components/inputList/InputHitosList.js` | 80 | `onPerformanceChange, onSummaryChange` |
| `front/src/components/programaProyectos/AlcanceProgramaConsolidado.js` | 132 | `onPerformanceChange, onSummaryChange` |
| `front/src/components/todoList/TodoList.js` | 84 | `onPerformanceChange` |

### 4.2 Valores derivados inestables

| Archivo | Línea | Acción |
|---|---|---|
| `front/src/components/inputList/InputCostosList.js` | 28 | Envolver `safeCostoEntregable` en `useMemo(() => Array.isArray(costoEntregable) ? costoEntregable : [], [costoEntregable])`. Apaga 3 avisos (L40, L44, L90). |
| `front/src/components/proyectoDetails/ResumenProgramaAgregado.js` | 45 | Envolver `programa = resumen?.programa || {}` en `useMemo` con `[resumen]`; o eliminar la variable si no se usa (el log dice `programa` unused en L45). |
| `front/src/components/proyectoDetails/ResumenProgramaAgregado.js` | 46 | Envolver `proyectos = resumen?.proyectos || []` en `useMemo` con `[resumen]`. Apaga 7 avisos (L62, L76, L86, L98, L108, L120, L134). |
| `front/src/components/proyectoDetails/ResumenProgramaAgregado.js` | 141 | Envolver `riesgos = t.riesgos || {}` en `useMemo` con `[t]`. Apaga el aviso de L149. |

### 4.3 Kanban `Task.js:48`

Aviso: dependencia compleja + falta `task?.horas_estimadas`.

Cambiar:

```js
useEffect(() => {
    setHorasEstimadas(task?.horas_estimadas ?? "");
}, [task && task.horas_estimadas]);
```

por:

```js
const horasEstimadasTask = task && task.horas_estimadas;

useEffect(() => {
    setHorasEstimadas(horasEstimadasTask ?? "");
}, [horasEstimadasTask]);
```

### 4.4 Pizarra `Whiteboard.js`

- Importar `useCallback`: `import React, { useCallback, useEffect, useRef, useState } from "react";`
- Mover `const clearCanvas = () => { ... }` (hoy en L334) a antes del `useEffect` de L59 y convertirlo en:

```js
const clearCanvas = useCallback(() => { ...cuerpo actual... }, []);
```

- En L77 quitar la coma extra:

```js
}, [projectId, dispatch, , isVisible]);   ->   }, [projectId, dispatch, isVisible, clearCanvas]);
```

- En L784 hacer pasivo el listener táctil:

```js
canvas.addEventListener("touchstart", (ev) => {
    const touch = ev.touches[0];
    if (touch) handlePointerDown({ clientX: touch.clientX, clientY: touch.clientY, button: 0 });
}, { passive: true });
```

### 4.5 Otras dependencias faltantes

| Archivo | Línea | Acción |
|---|---|---|
| `front/src/Routes.js` | 40 | Agregar `url` al array de dependencias. |
| `front/src/components/ProyectoDetailMatriz/CreateInteresados.js` | 168 | Agregar `generarSiguienteCodigo` o envolverlo en `useCallback` en el mismo componente. |
| `front/src/components/linkTable/LinkTable.js` | 69 | Agregar `row.original.Opcion, row.original.OpcionCustom`. |
| `front/src/components/scrum/AgileIndicators.js` | 94 | Agregar `sprints.length, stories.length`. |
| `front/src/components/scrum/DocsPanel.js` | 105 | Agregar `filterAlcance`. |
| `front/src/private/Batch.js` | 36 | Agregar `init`. |
| `front/src/private/Batch.js` | 46 | Agregar `dispatch` (estable, seguro). |
| `front/src/private/EditCriterio.js` | 39 | Agregar `dispatch`. |
| `front/src/private/EditOpcion.js` | 39 | Agregar `dispatch`. |
| `front/src/private/PrintBatch.js` | 193 | Agregar `dispatch`. |
| `front/src/private/SetupBatch.js` | 95 | Agregar `dispatch`. |
| `front/src/private/SetupBatch.js` | 130 | Agregar `dispatch, usuario`. |
| `front/src/private/SetupBatch.js` | 144 | Agregar `firstLoad` y validar manualmente que no genera bucle. |
| `front/src/private/SetupBatch.js` | 153 | Quitar `isCustom` del array de dependencias del `useCallback` (aviso de dependencia innecesaria). |

---

## 5. P2 — Calidad de código

### 5.1 Operadores mezclados (`no-mixed-operators`)

Agregar paréntesis explícitos. Casos exactos:

| Archivo | Línea | Reemplazo |
|---|---|---|
| `front/src/private/ProyectoDetail.js` | 2637 | `tipoProyecto && tipoProyecto.toString() === TIPO_PROYECTO_AGIL \|\| tipoProyecto && tipoProyecto.toString() === TIPO_PROYECTO_HIBRIDO` → `((tipoProyecto && tipoProyecto.toString() === TIPO_PROYECTO_AGIL) \|\| (tipoProyecto && tipoProyecto.toString() === TIPO_PROYECTO_HIBRIDO))` |
| `front/src/private/ProyectoDetail.js` | 2899 | `tipoProyecto && tipoProyecto.toString() === TIPO_PROYECTO_PREDICTIVO \|\| tipoProyecto && tipoProyecto.toString() === TIPO_PROYECTO_HIBRIDO` → `((tipoProyecto && tipoProyecto.toString() === TIPO_PROYECTO_PREDICTIVO) \|\| (tipoProyecto && tipoProyecto.toString() === TIPO_PROYECTO_HIBRIDO))` |
| `front/src/private/Timesheet.js` | 505 | `isSubmitted \|\| isCompleted && !horasVal` → `isSubmitted \|\| (isCompleted && !horasVal)` |
| `front/src/components/GanttChart/GanttChart.js` | 64 | Ver §3.6.4. |

### 5.2 Comparaciones (`eqeqeq`)

Cambiar a `===` / `!==`, validando coerción donde aplica:

| Archivo | Líneas | Detalle |
|---|---|---|
| `front/src/components/topMenu/TopMenu.js` | 62, 65 | `persona != undefined` → `persona !== undefined`; `persona != null` → `persona !== null`; `nombreCompleto != ""` → `nombreCompleto !== ""`. |
| `front/src/private/Membership.js` | 58 | `!=` → `!==`. |
| `front/src/private/PrintBatch.js` | 203 | `!=` → `!==`. |
| `front/src/private/Proyectos.js` | 517 | `!=` → `!==`. |
| `front/src/private/SetupBatch.js` | 101 | `isCustom == true` → `isCustom === true`. |
| `front/src/private/SetupBatch.js` | 104 | `opcion.id == key` → comparar con `String(opcion.id) === String(key)` si vienen tipos distintos; si no, `===`. |
| `front/src/private/SetupBatch.js` | 106 | `hasDefault.length == 0` → `=== 0`. |
| `front/src/sagas/project.js` | 174, 175 | `payload.modo == "P"` / `== "PR"` → `===`. |

### 5.3 Patrones vacíos (`no-empty-pattern`)

- `front/src/private/Config.js:7`: `function Config({}) {` → `function Config() {`.
- `front/src/private/Programas.js:7`: `function Programas({}) {` → `function Programas() {`.

### 5.4 Exportaciones anónimas (`import/no-anonymous-default-export`)

Convertir `export default [ ... ];` en variable + export en:

- `front/src/sagas/aprobaciones.js:100` → `const aprobacionesSagas = [ ... ]; export default aprobacionesSagas;`
- `front/src/sagas/controlCambio.js:52` → `const controlCambioSagas = [ ... ]; export default controlCambioSagas;`
- `front/src/sagas/encuesta-satisfaccion.js:115` → `const encuestaSatisfaccionSagas = [ ... ]; export default encuestaSatisfaccionSagas;`
- `front/src/sagas/informe-avance.js:107` → `const informeAvanceSagas = [ ... ]; export default informeAvanceSagas;`

### 5.5 Seguridad / accesibilidad / spread

- `front/src/private/Home.js:69`: agregar `rel="noreferrer"` al `<a target="_blank">`.
- `front/src/components/staffCard/StaffCard.js:11`: `alt="Staff Photo"` → `alt="Staff"` (o nombre real).
- `rest-spread-spacing`: `front/src/sagas/kanban.js:65,67`, además de `batch.js` ya visto en §3.2. Cambiar `... state` → `...state`.

---

## 6. P3 — Dependencias externas / decisión previa

No ejecutar sin confirmar la versión base (React 16 vs 17).

| Aviso | Origen | Acción propuesta |
|---|---|---|
| `componentWillUpdate has been renamed` | `react-dates` → `DayPicker` | Actualizar `react-dates` (hoy `^21.8.0`) o reemplazar el selector de fechas. No renombrar a `UNSAFE_` salvo decisión temporal. |
| `findDOMNode is deprecated in StrictMode` (dos stack traces) | `react-bootstrap@1` → `OverlayTrigger` / `Transition` vía `CheckTable` en `Proyectos.js` | Opción rápida: quitar `StrictMode` en `front/src/index.js`. Opción definitiva: actualizar/migrar esos componentes. |
| `scheduler.development.js: 'message' handler took 219ms` | Gantt / React scheduler | Medir de nuevo después de §3.6. Si persiste, revisar `syncGantt` y renders de `GanttChart`. |
| `[Violation] non-passive touchstart` | `Whiteboard.js:784` | Ya corregido en §4.4. |

---

## 7. Inventario completo de `no-unused-vars` (113)

Eliminar imports, estados o funciones sin uso. Si un símbolo se usa en otro archivo, no tocar. Lista exacta del log:

| Archivo (`front/src/...`) | Símbolos / líneas |
|---|---|
| `Routes.js` | `Programas` L17, `Interesados` L31, `ExternalRedirect` L37 |
| `api/index.js` | `uuidv4` L1 |
| `components/GanttChart/ActualizarAvanceModal.js` | `targetTasksCount` L52 |
| `components/GanttChart/GanttChart.js` | `InteresadosMultiSelect` L8, `editingId` L34 |
| `components/ProyectoDetailAnalisis/AnalisisImpacto.js` | `selectors` L4, `setTotalSum` L28, `setCriterios` L29, `setIsLoading` L34, `totalFinal` L40, `settotalFinal` L40, `handleSelectQuestion` L43, `handleCalificar` L47, `handleCloseModal` L141 |
| `components/ProyectoDetailAnalisis/ViewAnalisisAmbiental.js` | `AnalisisAmbiental` L3, `useSelector` L5, `selectors` L6, `id` L12, `setModalMessage` L15, `setShowLink` L16, `isLinkSaved` L18 |
| `components/ProyectoDetailMatriz/CreateInteresados.js` | `useSelector` L5, `TodoListForm` L10, `ViewInteresados` L11, `numeracion` L23, `setNumeracion` L23, `codigo` L26, `setEditIndex` L42, `mostrarTabla` L51, `fechaInicioAccion` L53, `verInteresados` L54, `setVerInteresados` L54, `mostrarInteresados` L55, `setMostrarInteresados` L55, `calcularFechaFin` L109, `tileClassName` L116, `handleAddAccion` L132, `eliminarInteresado` L239, `validateEmail` L245 |
| `components/ProyectoDetailMatriz/Interesado.js` | `Modal` L2, `DotLottieReact` L5, `useParams` L6, `selectors` L8, `doneTasks` L15, `removeFechaNoDisponibilidad` L157, `calculateTotalDays` L161 |
| `components/aprobaciones/SolicitarAprobacionModal.js` | `Row` L2, `Col` L2 |
| `components/contactPopup/ContactPopup.js` | `ConctactWidget` L3 |
| `components/controlCambio/ChangeControlModal.js` | `InputGroup` L2 |
| `components/informeAvance/InformeAvanceModal.js` | `handleQueHacemosAhora` L332 |
| `components/informeAvance/InformeAvancePdf.js` | `badgeStyle` L860 |
| `components/inputList/InputAlcanceEjecutado.js` | `useRef` L1 |
| `components/inputList/InputAlcanceList.js` | `Badge` L2 |
| `components/inputList/InputBeneficiosPlan.js` | `InputGroup` L2 |
| `components/inputList/InputCalidadEjecutado.js` | `useState` L3, `useMemo` L3 |
| `components/inputList/InputCostToList.js` | `useEffect` L1 |
| `components/inputList/InputRiesgosList.js` | `getResponsableName` L157 |
| `components/inputList/InputTexListWithDate.js` | `Alert` L2, `showAlert` L13, `setShowAlert` L13 |
| `components/kanban/AddNewTaskInput.js` | `Row` L2, `Col` L2 |
| `components/kanban/Column.js` | `Col` L11 |
| `components/kanban/InteresadoDropdown.js` | `interesadoId` L5 |
| `components/kanban/useEditField.js` | `RefObject` L2 |
| `components/linkTable/LinkTable.js` | `expanded` L90 |
| `components/pizarra/Whiteboard.js` | `content` L39, `screenToCanvas` L164, `dpr` L178 |
| `components/proyectoDetails/ResumenProgramaAgregado.js` | `programa` L45 |
| `components/proyectoDetails/RoleSettingsModal.js` | `sessionActions` L5 |
| `components/scrum/BurndownChart.js` | `dayIndex` L14 |
| `components/scrum/DocumentFormModal.js` | `labelFor` L5 |
| `components/sortTable/SortTable.js` | `getTableProps` L7 |
| `components/summaryChart/SummaryChart.js` | `Badge` L3, `metric` L119 |
| `components/surveyForm/SurveyModal.js` | `Form` L2 |
| `components/surveyForm/SurveyViewModal.js` | `Badge` L2, `getRatingColor` L20 |
| `components/todoList/TodoItem.js` | `hover` L19, `setHover` L19 |
| `layout/Default.js` | `goToCreateUser` L28 |
| `libs/errorLib.js` | `message` L5 |
| `private/Home.js` | `useState` L1, `useEffect` L1, `Carousel` L6, `StaffCard` L9, `responsive` L15 |
| `private/NewCriterio.js` | `useEffect` L1 |
| `private/NewOpcion.js` | `useEffect` L1 |
| `private/Nosotros.js` | `useState` L1, `useEffect` L1 |
| `private/PrintBatch.js` | `onError` L4 |
| `private/SetupBatch.js` | `Form` L3 |
| `private/Timesheet.js` | `Badge` L3 |
| `reducers/gantt.js` | `uuidv4` L1 |
| `reducers/opcionCustom.js` | `type` L1 |
| `reducers/project.js` | `getInteresadosByProjectId` L2, `analysisData` L279, `respuestaAnalisisAmbiental` L280 |
| `sagas/batch.js` | `take` L1, `setupTerminado` L39 |
| `sagas/contacto.js` | `push` L3 |
| `sagas/criterioCustom.js` | `take` L1 |
| `sagas/kanban.js` | `take` L1, `message` L84 |
| `sagas/opcionCustom.js` | `take` L1 |
| `sagas/session.js` | `innerCreateUsuario` L90, `awsId` L98 |

Nota: `editingId` en `GanttChart.js` ya se elimina en §3.6.2; no hacerlo dos veces.

---

## 8. Verificación obligatoria

### 8.1 Parseo estático de todos los archivos tocados

Desde la raíz del repo (PowerShell):

```powershell
$files = @(
  'front/src/components/inputList/InputTextList.js',
  'front/src/reducers/batch.js',
  'front/src/reducers/rolProyecto.js',
  'front/src/components/kanban/Kanban.js',
  'front/src/components/todoList/TodoListForm.js',
  'front/src/components/GanttChart/GanttChart.js',
  'front/src/components/aprobaciones/AprobacionesList.js',
  'front/src/reducers/aprobaciones.js',
  'front/src/sagas/aprobaciones.js'
)
node -e "const b=require('./front/node_modules/@babel/parser');const fs=require('fs');for(const f of process.argv.slice(1)){b.parse(fs.readFileSync(f,'utf8'),{sourceType:'module',plugins:['jsx','classProperties','objectRestSpread']});}console.log('OK')" @files
```

Agregar al array cualquier otro archivo modificado.

### 8.2 ESLint

```powershell
cd front
npx eslint src --ext .js
```

Esperado: 0 errores. Los warnings de P0 deben desaparecer. Si quedan `react-hooks/exhaustive-deps`, documentar el motivo antes de silenciar con `eslint-disable`.

### 8.3 Build (solo si se pide)

```powershell
cd front
$env:NODE_ENV='production'; npx react-scripts build
```

No usar `npm run build` en Windows (script con sintaxis Unix).

### 8.4 Prueba manual mínima

1. Login → Proyecto existente.
2. ToDo: crear/editar tarea con fecha.
3. Kanban: ver columnas con espaciado y mover tarjeta.
4. Gantt: crear/editar actividad; ver que no imprime `[]` en consola.
5. Pizarra: abrir y desplazarse en táctil/móvil.
6. Programa: pestaña Alcance consolidado; ver que los totales se refrescan.
7. Aprobaciones: abrir la pestaña, desplazarse y esperar >10 s / cambiar de ventana y volver; no debe parpadear ni saltar el scroll. Votar y confirmar que tampoco salta.

---

## 9. No incluido

- Migraciones SQL (`DB-2026110*`): no están en el remoto; fuera de alcance.
- Duplicados de interesados / email por proyecto: el commit `163e660` ya trae fixes de código; la BD sigue sin validarse.
- Alineación React 16 vs 17: decisión previa, ver §6.
- Commits, push, publicación: prohibido sin pedido explícito.

---

## 10. Evaluación de P3 (2026-11-28)

Ejecutado parcialmente (2026-11-28). P0, P1, P2 y el inventario de `no-unused-vars`
están completos con ESLint 0 errores / 0 warnings, Babel OK y build de producción OK.
Quedó documentada la viabilidad de cada ítem de P3 con la restricción acordada de
**no cambiar la versión de React**; al volver a aparecer los avisos en cada pestaña,
el usuario eligió quitar `StrictMode`:

| Aviso | Resultado de la evaluación |
|---|---|
| `componentWillUpdate has been renamed` (`react-dates`) | `react-dates@21.8.0` es la última versión publicada, así que no hay actualización posible. Quitar `StrictMode` **no** suprime este aviso: React 17 lo emite también fuera de StrictMode para el método sin prefijo. Solo lo quitan parchear la dependencia (renombrar a `UNSAFE_`) o reemplazar el selector de fechas. Es dev-only e inofensivo. |
| `findDOMNode is deprecated in StrictMode` (`react-bootstrap@1.6.8`) | Se aplicó la salida rápida: se quitó `StrictMode` de `front/src/index.js` y el aviso desapareció. La salida definitiva sería migrar a react-bootstrap v2+, cambio mayor no cubierto por este plan. |
| `scheduler.development.js: 'message' handler took 219ms` | Requiere medición real en navegador tras P0; no medible en este checkout. Los 3 avisos de `GanttChart` que alimentaban ese render ya se apagaron con el `useMemo` de `tasks`. |
| `[Violation] non-passive touchstart` | Ya corregido en §4.4 (`{ passive: true }`). |

Checklist de validación manual generado en `checklist-validacion.md` (§8.4).

---

## 11. Avisos extra reportados el 2026-11-28

El usuario pegó el log real de consola. Se corrigió todo lo que era del front:

| Aviso del log | Corrección |
|---|---|
| `Unsupported style property font-size` / `font-weight` en `Nosotros` | `style={{ fontSize, fontWeight }}` en `private/Home.js`. |
| `Each child in a list should have a unique "key" prop` en `ProyectoDetail` | `key={val.clave}` en los `Dropdown.Item` del periodo. |
| `Failed prop type: title is required in DropdownButton` | `getPlazoPeriodoTitle()` y `getDesviacionPeriodoTitle()` con fallback «Seleccionar periodo». |
| `Received true for a non-boolean attribute pill` | `<label pill bg>` → `<Badge pill variant>` en control de cambios. |
| `value prop on input should not be null` | `value={link || ''}` en `GoogleDocInputCheckerComponent`. |
| `Invalid DOM property class` | `<select className>` en `ProyectoDetail`. |
| `Can't perform a React state update on an unmounted component` (`DocsPanel`) | `mountedRef` con guard en los `.then/.catch/.finally` y en el efecto de solicitudes. |
| `Failed to load animation data from URL ... lottie.host` | Se quitó `DotLottieReact` del estado vacío de ToDo; icono Bootstrap local. El bundle bajó ~48 KB. |
| `Saga: Logs enviados al reducer correctamente` y `console.log(data)` | Logs de debug eliminados. |
| Enlaces sin `rel` | `rel="noopener noreferrer"` en `Proyectos.js`, `ViewAnalisisAmbiental.js` y `AnalisisImpacto.js`. |
| `value prop on textarea should not be null` (segundo reporte) | `loadFromDetail()` normaliza con `?? ''` los campos que alimentan inputs/textarea; `portafolio` y `tipos_informes` usan `?? null` para no convertir `NULL` en `''` / `[]` al guardar. Igual fallback en `ProyectoNew.js`. |
| `Failed prop type: title is required in DropdownButton` (`Column.js`) | El menú de estado de Kanban ahora pasa `title` con icono. |
| `value prop on input should not be null` (tercer reporte, proyecto 94) | Booleanos de `loadFromDetail` normalizados con `!!` y `value` redundante quitado en los `Form.Check` (Pendiente Asignación, firmas externas, autoridad control de cambios). |
| `Each child in a list should have a unique "key" prop` en `option` | `key={tipo.id}` en `ProyectoDetail.js` y `ProyectoNew.js`. |

Los errores HTTP `GET /resultadoAnalisis/:id` (404) y `GET /analisisAmbiental/:id` (500)
ocurrían porque el backend trataba «sin registros» como error. Con autorización del
usuario se cambió `api/**` para devolver `200` con `null` / `[]`. Al quitar `StrictMode`
de `front/src/index.js` desapareció `findDOMNode`, pero **sigue** el aviso de
`componentWillReceiveProps` de `DateInput`: React 17 lo emite aunque no haya StrictMode
(confirmado en `react-dom.development.js`). Es un aviso de desarrollo de
`react-dates@21.8.0`, sin impacto en producción. El `[Violation] 'click' handler took
168/198ms` es una medición de Chrome, no un aviso de React.

Revisión de regresiones (2026-11-28): los endpoints de análisis son compatibles con
`[]` / `null` en todos sus callers; no hay riesgo alto ni medio. Se corrigió que
`portafolio` y `tipos_informes` pasaran de `NULL` a `''` / `[]` al guardar, lo que
añadía encabezados vacíos al PDF.

Validación tras este bloque: ESLint 0/0, Babel OK en 90 archivos, `node --check` OK en los
3 archivos del backend y build de producción OK. Falta la comprobación manual en dev.

## 12. Requerimientos posteriores (2026-11-29)

El cliente informó 4 puntos nuevos, fuera del plan original. Estado:

1. **ToDo con categoría y filtros — implementado.** `tarea.tipo` acepta `BUG`,
   `PROBLEMA`, `IMPEDIMENTO` y `GENERAL` (default). Se captura en `TodoListForm` (también
   en `ProyectoNew`), se muestra como badge y se puede cambiar desde la tarjeta
   (`TodoItem`). La pestaña To Do filtra por estado, tipo, interesado y prioridad; los
   filtros viajan por Redux/saga a `GET /tarea/todo`. El cambio de categoría usa
   `PUT /tarea/:id/tipo` y conserva los filtros activos. Falta ejecutar
   `api/sql-scripts/DB-20261129-todo-tipo.sql` en cada entorno y validar en dev.
2. **Beneficios de programa con KPI/OKR — implementado.** Cada objetivo estratégico dentro
   de `proyecto.beneficios` (JSONB) acepta hasta 5 KPI/OKR opcionales con tipo (`KPI`/`OKR`),
   nombre, meta, sentido (`>=`/`<=`), varios responsables e historial de mediciones con fecha.
   El alta está en `InputBeneficiosPlan`, las mediciones en `InputBeneficiosEjecutado` y el
   informe de programa (modal y PDF) muestra beneficios y el estado de cada indicador con la
   última medición ≤ `fechaInforme`. Sin SQL ni cambios de backend. El usuario probó el punto
   en dev y reportó que el badge no cambiaba y que el selector de responsables desalineaba
   el formulario. Ajuste del 2026-11-30: `libs/kpiOkr.js` usa fecha local, acepta valor+fecha
   del alta como primera medición y normaliza `mediciones`/`historial` y claves alternativas;
   la lista del alta muestra el badge de estado y el selector de responsables pasó a un
   dropdown compacto con casillas. Falta repetir la validación en dev.
3. **Módulo de notificaciones — implementado.** Tablas `notificacion_config` y `notificacion`
   (`DB-20261129-notificaciones.sql`), endpoints `/notificaciones*`, campana en el TopMenu con
   badge y polling de 30 s + foco (sin parpadeo, flag `notificacionesLoading`), configuración
   por proyecto/programa con destinatarios (miembros e interesados con correo), frecuencia
   `6/12/24/48 h` y horario. El job del API corre cada 5 min y analiza a la hora configurada:
   ToDo/Kanban/Gantt vencidos, entregables, hitos, planes de respuesta y beneficios con fecha
   pasada; en programas incluye los proyectos hijos. Los planes de contingencia quedan
   excluidos por no tener fecha. Envía un resumen por SES a los mismos destinatarios y deja
   constancia en la bandeja. `NOTIFICACIONES_JOB=false` desactiva el job. Falta validación en dev.
4. **Aprobaciones que pestañean — corregido.** Ver §3.7 (ajuste final): flag
   `solicitudesLoading` separado del `isLoading` de los modales, fetch duplicado
   eliminado y refreshes post-voto deduplicados. Falta validación manual en dev.

Validación de este bloque: `node --check` OK en 4 archivos del backend, ESLint 0/0,
Babel OK en 99 archivos, build de producción OK (incluye puntos 2 y 3; `node --check` OK en 7 archivos del backend).