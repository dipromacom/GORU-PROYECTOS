# GORU — Contexto para agentes

Documento de onboarding para que un agente entienda el proyecto sin re-explorarlo.
Leer completo antes de tocar código. Mantenerlo actualizado al cerrar cambios.

## 1. Qué es y estructura

Plataforma de gestión de proyectos (GORU). Monorepo sin `package.json` raíz:

- `api/`: Node + Express + Sequelize + PostgreSQL.
- `front/`: Create React App (`react-scripts` 4) + Redux + redux-saga + React-Bootstrap 1.
- `front/build/`: bundle compilado (suele estar desactualizado; recompilar antes de validar).
- No hay `.env` versionados ni tests automatizados.

## 2. Reglas duras del front (OBLIGATORIO)

- **React 16**: no usar APIs de React 18 (`createRoot`, `useSyncExternalStore`, etc.).
  Nota: `front/package.json` declara `react@17.0.2`; alinear a 16 antes de publicar.
- **PROHIBIDO `?.` (optional chaining) y `??` (nullish coalescing) en el API (`api/**`).**
  En backend usar `x && x.y`, `typeof x === 'object'`, valores por defecto con `||`.
  En el front (React) sí se permite `?.` y `??`.
- React-Bootstrap v1: `<Badge variant="...">` / `<Button variant="...">`; **nunca** `bg=`.
- Hooks permitidos (React 16.8+). Evitar dependencias nuevas sin validar React 16.
- Toda la UI y los mensajes en español.
- No recompilar `front/build` a mano: usar el comando de build de §3.

## 3. Cómo ejecutar

Windows (PowerShell):
```powershell
cd api; $env:NODE_ENV='dev'; node index-goru.js
cd front; npm start
```
Linux/macOS:
```bash
cd api && NODE_ENV=dev node index-goru.js
cd front && npm start
```
Build de producción (Linux/macOS): `cd front; npm run build`.
Windows: `cd front; $env:NODE_ENV='production'; npx react-scripts build` (el script
`NODE_ENV=production ...` falla en PowerShell).

Variables locales (crear, no versionar):
- `api/.env.dev`: `DB_NAME`, `DB_USER`, `DB_PASS`, `DB_HOST`, `HTTP_PORT`, `HTTPS_PORT`, `SECRET`.
- `front/.env.development`: `REACT_APP_API_URL=http://localhost:<puerto>`.
- Solo en dev se levanta HTTP (`HTTP_PORT`); en prod usa HTTPS con certificados.

## 4. Backend

- Entrada: `api/index-goru.js`; todos los routers se montan en `/api`.
- Patrón: `routes/*.js` → `controllers/*.js` → `utils/*.js` → `models/*.js`.
- Auth: `SecurityUtils.validateToken(handler)` valida JWT (`Authorization: Bearer <token>`,
  secreto `SECRET`) y ejecuta `handler(req,res)` con `req.userPayload = { id, email }`.
  **No usa `next`**; el controller responde directo.
- Modelos: `api/models/index.js` (Sequelize, `timestamps: false`). Conexión: `api/db/index.js`.
- Migraciones manuales: `api/sql-scripts/*.sql`. No hay `sequelize.sync`; si se agrega una
  columna al modelo hay que crear y ejecutar el SQL en cada entorno.
- Logs: `api/logger/logger`.
- Verificación mínima: `node --check <archivo>`.

## 5. Front

- CRA 4 (`react-scripts`), Redux + redux-saga + connected-react-router.
- Llamadas HTTP: `front/src/api/index.js` (`api` sin token, `apiWithToken` con JWT).
- Estado por módulo (patrón duck): `front/src/reducers/<modulo>.js` con `types`, `actions`,
  `selectors` y reducer por defecto; efectos en `front/src/sagas/<modulo>.js`.
- Sesión: `front/src/reducers/session.js`. Rutas: `front/src/Routes.js` + `front/src/private/*`.
- Páginas grandes: `ProyectoDetail.js`, `Proyectos.js`, `AdminPlatform.js`, `Timesheet.js`.
- Verificación sin compilar (desde la raíz):
```powershell
node -e "const b=require('./front/node_modules/@babel/parser');const fs=require('fs');const f='front/src/private/Timesheet.js';b.parse(fs.readFileSync(f,'utf8'),{sourceType:'module',plugins:['jsx','classProperties','objectRestSpread']});console.log('OK')"
```

## 6. Dominio y reglas de negocio

- `Proyecto.modo`: `A` = actividad/personal, `P` = proyecto, `PR` = programa.
- Jerarquía programa→proyectos: `proyecto.programa_id`. Crear proyecto desde un programa
  envía `programa_id` (query `?modo=P&programaId=..&programaNombre=..` en `/projects/new`).
- Estados: `C` creado, `P` planificado, `S` iniciado, `X` ejecutado, `E` cerrado.
- `usuario.empresa` (FK `Empresa`). `Empresa.ia_habilitada` (bool, default true).
- IA efectiva = `config_ia.ia_habilitada` (global) **AND** `empresa.ia_habilitada`
  (empresa del usuario). Endpoint público: `GET /api/config-ia` (`getConfigIaPublica`).
- Permisos por proyecto: `api/utils/permiso-proyecto-utils.js` y claves `P.*`
  (`GANTT_GEST`, `TODO_GEST`, `KANBAN_GEST`, `SCRUM_GEST`, `PIZARRA_GEST`,
  `LECCIONES_VER/GEST`, `INTERESADOS_VER/GEST`, etc.). El creador tiene todos.
- Horas estimadas: `gantt_task`, `tarea` y `kanban_task` tienen `horas_estimadas`.
  Timesheet la usa como esfuerzo asignado. En Gantt, vacío = `duration × 8`.
- Timesheet (`timesheet_entry`): `task_id`, `task_type` (`gantt|tarea|kanban`),
  `fecha`, `horas`, `estado` (`borrador|enviado`). Registrar tiempo de otro usuario exige
  ser creador o tener alguna clave `*_GEST`. Reglas: `horas_estimadas` manda; Gantt sin
  estimación usa `duration × 8`; ToDo/Kanban sin estimación quedan `null` (UI «—», sin
  tope). Tareas cerradas solo aparecen si tienen horas en el periodo.
- ToDo (`tarea.tipo`): clasificación `BUG` / `PROBLEMA` / `IMPEDIMENTO` / `GENERAL`
  (default `GENERAL` para tareas viejas). Se captura al crear y se puede cambiar en la
  tarjeta; filtros de la pestaña To Do: estado, tipo, interesado y prioridad. El REST
  `/tarea/todo` y `/tarea/usuario/:id` aceptan `tipo`, `interesadoId` y `prioridad`.
  Migración manual: `api/sql-scripts/DB-20261129-todo-tipo.sql` (no ejecutada aquí).
- Beneficios de programa (KPI/OKR): dentro de `proyecto.beneficios` (JSONB), cada objetivo
  estratégico puede tener hasta **5 KPI/OKR opcionales** con `tipo` (`KPI`/`OKR`), `nombre`,
  `meta`, `sentido` (`>=`/`<=`), `responsables[]` y `valores[{fecha, valor, observacion}]`.
  No hay columnas nuevas ni SQL. El informe (modal y PDF) muestra los beneficios y el estado
  de cada indicador con la última medición ≤ `fechaInforme`. El estado también se muestra en
  la lista del alta (planificado), calculado con fecha local; si se cargó valor + fecha en el
  alta se toma como primera medición. `libs/kpiOkr.js` normaliza también `mediciones`,
  `historial` y claves `fecha_medicion`/`valorActual`. El selector de responsables del alta
  es un dropdown compacto con casillas (no un `select multiple`).
- Notificaciones: configuración por proyecto/programa (`notificacion_config`) con destinatarios
  elegibles entre miembros e interesados con correo, frecuencia `6/12/24/48 h` y horario de envío.
  Bandeja por usuario (`notificacion`) con campana en el TopMenu (polling 30 s + foco) y badge de
  no leídas. El job del API corre cada 5 min, detecta ToDo/Kanban/Gantt vencidos, entregables,
  hitos, planes de respuesta y beneficios con fecha pasada; en programas incluye los proyectos
  hijos. Envía un resumen por correo (SES) con los mismos destinatarios y registra cada aviso.
  Ejecutar `api/sql-scripts/DB-20261129-notificaciones.sql`; `NOTIFICACIONES_JOB=false` desactiva
  el job (útil antes de la migración).
- Aprobaciones: `SolicitudAprobacion` + `AprobacionFirmante`. Votar requiere estado
  `EN_PROCESO` + ser firmante + voto `PENDIENTE` (+ licencia/superadmin según backend).
  La UI refresca cada 10 s y al recuperar foco.
- Interesados: en `reducers/project.js` `interesado` es la **lista del proyecto**
  (la consume `ProyectoDetail`) y `interesados` es el **detalle por id** (lo usa `Interesado.js`).
  CREATE/UPDATE escriben en `interesado`. El correo es único **por proyecto**:
  `CREATE` valida con 409 en `interesados-utils.js`; `UPDATE` aún no valida. El índice
  `interesados_proyecto_email_unique` (`DB-20261108-interesados-email-por-proyecto.sql`)
  puede no estar aplicado; si la BD conserva el `UNIQUE` global, el mismo email entre
  proyectos falla con 500.
- Programa: en modo `PR`, la pestaña Alcance muestra un consolidado **solo lectura** si el
  usuario tiene `PROGRAMA_PROYECTOS_VER`; sin permiso se mantiene el alcance manual.
- Kanban: `kanban_task.color` acepta 5 colores pastel (amarillo, verde, azul, rosa, morado)
  o `null`; se persiste con `syncKanban`.
- Lecciones aprendidas: tienen **sub pestaña propia** en la sección de resumen de
  Datos Generales (al lado de **Aprobaciones**), en proyectos y programas; se listan en
  una tabla con acciones **Aprobar / Editar / PDF / Eliminar** (borrado con doble
  validación: hay que escribir `ELIMINAR`). «Aprobar» usa el flujo de aprobaciones con
  `moduloTipo = LECCION_APRENDIDA`. Como el resto de sub pestañas de resumen, solo se
  muestran con el proyecto en estado planificado/ejecutado/cerrado.
- Reportes de horas usan `usuario.username` como correo (Persona no tiene email).

## 7. Estado actual y cambios recientes (2026-11-14)

Base: `HEAD 163e660` (bug fixes ya pusheados). Encima están **sin commit** los cambios
del `plan de mejoras.md` (P0–P2 + limpieza de lint) en `front/src/**`; `plan de mejoras.md`
está sin trackear. Verificar `git status` antes de asumir qué está desplegado.

| Área | Qué quedó implementado | Dónde tocar |
|---|---|---|
| Sesión | Sin bucle `/login` ↔ `/membership`. `getCurrentSession` restaura `userSystem` con `GET /usuario/:id`; si falla, cierra Cognito y emite `GET_CURRENT_SESSION_ERROR`. `App` espera `persistStore.bootstrapped`; `redux-persist` no guarda flags de auth. | `sagas/session.js`, `reducers/session.js`, `store.js`, `App.js`, `layout/Default.js`, `private/Membership.js` |
| Interesados | Lista `interesado` vs detalle `interesados`; CREATE/UPDATE actualizan la lista; refresh al entrar a Matriz/Crear y al asignar rol; guardar detalle sin reload; email único por proyecto (SQL pendiente). | `api/models/interesados.js`, `api/utils/interesados-utils.js`, `ProyectoDetailMatriz/*`, `ProyectoDetail.js`, `reducers/project.js`, `sagas/project.js` |
| Gantt | Campo **Horas estimadas (opcional)** al crear/editar; vacío = `duration × 8`; viaja por `createTask`/`editTask`/`syncGantt`; sin SQL nuevo. | `GanttChart.js`, `reducers/gantt.js`, `api/utils/gantt-utils.js` |
| Timesheet | Esfuerzo = `horas_estimadas`; Gantt fallback `duration × 8`; ToDo/Kanban sin estimación = `null` («—», sin tope); cerradas solo con horas en el periodo; >8 h/día rojo; con horas guardadas azul; vista Día; conserva `task_type` al editar la grilla. | `api/utils/timesheet-utils.js`, `Timesheet.js`, `Timesheet.css`, `reducers/timesheet.js`, `sagas/timesheet.js` |
| ToDo | Columna `horas_estimadas`; captura al crear y edición inline; `PUT /tarea/:id/horas-estimadas`; el reducer actualiza `todo`. | `api/models/tarea.js`, `controllers/tarea.js`, `routes/tarea.js`, `utils/tareas-utils.js`, `TodoListForm.js`, `TodoItem.js`, `reducers/project.js`, `sagas/project.js` |
| Kanban | Columnas `horas_estimadas` y `color` (5 pastel + `null`); se elige en la tarjeta; persiste con `syncKanban`; cerrada no muestra selector. | `api/models/kanbanTask.js`, `controllers/kanban.js`, `utils/kanban-utils.js`, `Task.js`, `Task.css`, `reducers/kanban.js` |
| Alcance / programa | En `PR` con `PROGRAMA_PROYECTOS_VER`, consolidado **solo lectura**; botones **Agregar proyecto existente** y **Nuevo proyecto**; sin permiso, alcance manual editable. | `ProyectoDetail.js`, `ProgramaProyectos.js`, `AlcanceProgramaConsolidado.js`, `api/utils/programa-utils.js` |
| Informe de avance | **Indicadores del Informe** (entregables, hitos, tareas, cambios, encuestas, riesgos, lecciones) y lecciones filtradas hasta `fechaInforme`; mismo cálculo en modal y PDF. | `InformeAvanceModal.js`, `InformeAvancePdf.js`, `leccionesAprendidas/LeccionesAprendidas.js` |
| Lecciones aprendidas | Ya **no** van dentro del encabezado de Datos Generales: son **sub pestaña propia** en la sección de resumen, junto a **Aprobaciones**, en proyectos y programas. Lista ordenada (tabla) con **Aprobar / Editar / PDF / Eliminar**; borrado con doble validación (escribir `ELIMINAR`). «Aprobar» usa el flujo de aprobaciones con `moduloTipo = LECCION_APRENDIDA`. Nuevo PDF por lección. | `ProyectoDetail.js`, `leccionesAprendidas/LeccionesAprendidas.js`, `leccionesAprendidas/LeccionAprendidaPdf.js`, `aprobaciones/moduloLabels.js` |
| Licencias / IA | Selector muestra «(Gratuito)» para personal y «(Pagado)» para Equipos/Corporativo. IA efectiva = `config_ia` global AND `empresa.ia_habilitada`. | `AdminPlatform.js`, `libs/planLicencia.js`, `api/utils/empresa-utils.js`, `api/utils/config-ia-utils.js` |
| Registro rápido | Etiqueta «Actividad (Gantt / To Do / Kanban)»; sin cambio de contrato. | `RegistrarTiempoModal.js` |
| ToDo: tipo y filtros (2026-11-29) | `tarea.tipo` con Bug / Problema / Impedimento / General; badge y selector en la tarjeta; alta también en `ProyectoNew`; filtros estado + tipo + interesado + prioridad. Requiere ejecutar `DB-20261129-todo-tipo.sql`. | `api/models/tarea.js`, `api/utils/tareas-utils.js`, `api/controllers/tarea.js`, `api/routes/tarea.js`, `TodoListForm.js`, `TodoItem.js`, `TodoList.js`, `ProyectoDetail.js`, `libs/tipoTodo.js` |
| KPI/OKR en beneficios (2026-11-29, ajuste 2026-11-30) | Hasta 5 por objetivo estratégico, opcionales, con meta/valor/fecha/responsables e historial de mediciones. El informe de programa (modal y PDF) muestra beneficios y estado a `fechaInforme`. El alta muestra el badge de estado y usa un selector compacto de responsables; fecha local y primera medición desde valor+fecha. Sin SQL ni cambios de backend. | `InputBeneficiosPlan.js`, `InputBeneficiosEjecutado.js`, `InformeAvanceModal.js`, `InformeAvancePdf.js`, `libs/kpiOkr.js` |
| Notificaciones (2026-11-29) | Config por proyecto/programa con destinatarios, frecuencia y horario; campana con polling 30 s y badge; job cada 5 min que detecta vencimientos (ToDo/Kanban/Gantt, entregables, hitos, planes de respuesta, beneficios) y envía resumen por SES. Programa incluye proyectos hijos. Requiere `DB-20261129-notificaciones.sql`. | `api/models/notificacion*.js`, `api/utils/notificacion-utils.js`, `api/controllers/notificacion.js`, `api/routes/notificacion.js`, `api/index-goru.js`, `front/src/components/notificaciones/*`, `TopMenu.js`, `ProyectoDetail.js`, `reducers/notificaciones.js`, `sagas/notificaciones.js` |
| Plan de mejoras (P0–P2) | Aprobaciones sin parpadeo: refresco en background (10 s / foco / 3.º refresh post-voto), `solicitudesLoading` separado del `isLoading` de los modales y fetch duplicado eliminado; dependencias de hooks estabilizadas; `clearCanvas` en `useCallback` con `touchstart` pasivo; `eqeqeq`, operadores mezclados, exports anónimos y variables sin uso corregidos. **No se cambió la versión de React.** | `AprobacionesList.js`, `reducers/aprobaciones.js`, `sagas/aprobaciones.js`, `Whiteboard.js`, `Task.js`, `SetupBatch.js`, `Batch.js` |
| Consola (extra 2026-11-28) | Estilos `fontSize`/`fontWeight` en Home; `<Badge pill variant>` en control de cambios; `title` con fallback y `key` en `DropdownButton`; `<select className>`; `value={link \|\| ''}`; `DocsPanel` con guard de desmontaje; animación Lottie remota reemplazada por icono local; logs de debug y `rel="noopener noreferrer"` en enlaces nuevos; `NULL` preservado en `portafolio`/`tipos_informes` al guardar. | `private/Home.js`, `ProyectoDetail.js`, `GoogleDocInputCheckerComponent.js`, `DocsPanel.js`, `TodoList.js`, `sagas/project.js`, `sagas/projectLogSagas.js` |
| Análisis ambiental (2026-11-28) | «Sin datos» ya no es error: los endpoints devuelven 200 con `[]` / `null`. | `api/controllers/analisis-ambiental.js`, `api/controllers/resultado-analisis-ambiental.js`, `api/utils/analisis-impacto-utils.js` |
| Migraciones | 6 SQL nuevos; ejecutar manualmente (el de interesados queda pendiente de deduplicar; el de ToDo es obligatorio para los filtros; el de notificaciones es obligatorio antes de iniciar el job). | `api/sql-scripts/DB-20261103-empresa-ia.sql`, `DB-20261108-horas-estimadas-todo-kanban.sql`, `DB-20261108-kanban-color-tarjeta.sql`, `DB-20261108-interesados-email-por-proyecto.sql`, `DB-20261129-todo-tipo.sql`, `DB-20261129-notificaciones.sql` |

Validación estática del plan de mejoras: Babel OK en 99 archivos modificados; ESLint
**0 errores / 0 warnings**; build de producción OK (`NODE_OPTIONS=--openssl-legacy-provider
npm run build`). Falta la validación manual en dev de Aprobaciones y del resto de flujos
tocados.

## 8. Pendientes y riesgos

1. **Interesados / SQL**: no ejecutar `DB-20261108-interesados-email-por-proyecto.sql` hasta
   deduplicar `(proyecto_id, lower(email))`. Si la BD conserva `interesados_email_key`, el
   mismo email entre proyectos da 500. `UPDATE` no valida duplicados; con el índice fallará
   con 500 (falta devolver 409). Antes de borrar duplicados reasignar referencias:
   `evaluaciones_interesados.interesado_id`, `no_disponibilidad.interesado_id`,
   `tarea.id_interesado`, `kanban_task.interesadoId`, `gantt_task.interesados_id`.
2. **Gantt/Timesheet**: validar en dev que la estimación explícita llegue al esfuerzo, que
   editar una actividad no la pierda y que el badge `critical` (<5 h) siga bien.
3. **Interesados / vinculación**: validar asignar rol → `Crear-Interesado` muestra el usuario
   y autocompleta. `GET_USUARIOS_PROYECTO` exige `PROYECTO_MIEMBROS_VER`; un usuario con solo
   `INTERESADOS_GEST` puede ver el selector vacío.
4. **Build Windows**: `npm run build` falla por sintaxis Unix; usar el comando de §3.
   `front/build` está desactualizado.
5. **IA por proyecto**: diferida (hoy solo global + empresa).
6. **Deuda React**: `package.json` declara 17.0.2; alinear a 16 antes de publicar. Por
   decisión del usuario (2026-11-22) **no se cambia la versión de React por ahora**. No
   confundir con la prohibición de `?.`/`??`, que aplica solo al API.
7. **Tests**: no hay suite automatizada; validar manualmente los flujos tocados con datos de
   dos proyectos/empresas.
8. **Plan de mejoras / validación manual**: comprobar en dev que Aprobaciones no parpadea
   ni salta el scroll tras 10 s, cambio de foco/enfoque, al votar (incluido el 3.º
   refresco) ni al abrir la modal «Nueva Solicitud». Revisar también Pizarra (limpiar/touch), Batch/SetupBatch, Kanban e
   Interesados tras la limpieza de hooks y código sin uso. Checklist en
   `checklist-validacion.md`.
9. **P3** (decisión del usuario 2026-11-28): no cambiar React ni dependencias. Se quitó
   `StrictMode` de `front/src/index.js`: eso elimina `findDOMNode` y las variantes
   `UNSAFE_`, pero **no** el aviso de `componentWillReceiveProps` sin prefijo, porque
   React 17 lo emite también fuera de StrictMode (verificado en
   `react-dom.development.js`). Ese aviso viene de `react-dates@21.8.0` (sin versión
   corregida) y solo aparece en dev. El aviso del scheduler requiere medición en
   navegador. Detalle en `plan de mejoras.md` §10.
10. **Consola (extra 2026-11-28)**: validar en dev `/home`, `/programs` y un proyecto con
    y sin análisis ambiental. Ya no aparece `findDOMNode`; sigue el aviso de
    `componentWillReceiveProps` de `DateInput` (dev only, inofensivo). Se normalizaron
    los campos de `loadFromDetail` que podían llegar `null`
    (`value` en `textarea`/input y booleanos de `Form.Check`) y se agregó `title` al menú
    de `Column` de Kanban y `key` a las `option` de tipo de proyecto.
    `[Violation] 'click' handler took 168/198ms` es medición de Chrome, no warning
    de React.
11. **ToDo tipo (2026-11-29)**: ejecutar `api/sql-scripts/DB-20261129-todo-tipo.sql` en cada
    entorno antes de probar los filtros. Validar alta en `ProyectoDetail` y en
    `ProyectoNew`, cambio de categoría desde la tarjeta, y los 4 filtros (estado, tipo,
    interesado, prioridad). Las tareas viejas quedan como `GENERAL`.
12. **KPI/OKR en beneficios**: validar en un programa que se cargan hasta 5 por objetivo,
    que se registran mediciones con fecha y que el informe y su PDF muestran el estado
    correcto al cambiar `fechaInforme` (incluyendo mediciones posteriores, que deben
    ignorarse). Tras el ajuste del 2026-11-30: confirmar que el badge «En progreso» aparece
    en la lista del alta al cargar valor + fecha, que el dropdown de responsables no
    desalinea el formulario y que el informe respeta la fecha local.
13. **Notificaciones**: ejecutar `api/sql-scripts/DB-20261129-notificaciones.sql` en cada entorno
    antes de iniciar el API (o arrancar con `NOTIFICACIONES_JOB=false`). Probar la campana, el
    badge, «Marcar todas como leídas», la configuración de destinatarios/frecuencia/horario y
    el correo resumen con un ToDo/Kanban/Gantt vencido (y en un programa con proyectos hijos).

## 9. Archivos clave

- Backend: `api/routes/proyecto.js`, `api/controllers/proyecto.js`, `api/utils/proyecto-utils.js`,
  `api/utils/programa-utils.js`, `api/utils/timesheet-utils.js`, `api/controllers/timesheet.js`,
  `api/models/interesados.js`, `api/utils/interesados-utils.js`,
  `api/controllers/tarea.js`, `api/utils/tareas-utils.js`, `api/models/tarea.js`,
  `api/controllers/kanban.js`, `api/utils/kanban-utils.js`, `api/models/kanbanTask.js`,
  `api/utils/empresa-utils.js`, `api/utils/config-ia-utils.js`,
  `api/controllers/admin-platform.js`, `api/utils/permiso-proyecto-utils.js`,
  `api/controllers/analisis-ambiental.js`, `api/controllers/resultado-analisis-ambiental.js`,
  `api/utils/analisis-impacto-utils.js`.
- Front: `front/src/private/ProyectoDetail.js`, `ProyectoNew.js`, `Proyectos.js`,
  `Timesheet.js`, `AdminPlatform.js`, `front/src/components/programaProyectos/ProgramaProyectos.js`,
  `front/src/components/programaProyectos/AlcanceProgramaConsolidado.js`,
  `front/src/components/GanttChart/GanttChart.js`,
  `front/src/components/todoList/TodoListForm.js`, `front/src/components/todoList/TodoItem.js`,
  `front/src/components/todoList/TodoList.js`, `front/src/libs/tipoTodo.js`,
  `front/src/components/inputList/InputBeneficiosPlan.js`, `front/src/components/inputList/InputBeneficiosEjecutado.js`,
  `front/src/components/informeAvance/InformeAvanceModal.js`, `front/src/components/informeAvance/InformeAvancePdf.js`,
  `front/src/libs/kpiOkr.js`,
  `front/src/components/notificaciones/NotificacionesBell.js`, `NotificacionesConfigModal.js`,
  `front/src/components/topMenu/TopMenu.js`, `front/src/reducers/notificaciones.js`,
  `front/src/sagas/notificaciones.js`,
  `front/src/components/kanban/Task.js`,
  `front/src/components/aprobaciones/AprobacionesList.js`,
  `front/src/components/informeAvance/InformeAvanceModal.js`,
  `front/src/components/informeAvance/InformeAvancePdf.js`,
  `front/src/components/timesheet/RegistrarTiempoModal.js`.
- Redux: `front/src/reducers/{project,gantt,kanban,timesheet,aprobaciones,programa}.js` y sus sagas.
- SQL: `api/sql-scripts/` (ejecutar manualmente; ver §7 y §8).

## 10. Checklist antes de entregar

1. Backend tocado: `node --check` en cada archivo.
2. Front tocado: parsear con `@babel/parser` (ver §5).
3. Si se agregó/cambió una columna: crear y ejecutar el SQL.
4. Probar el flujo manual (dev) y, si aplica, build en `front/` (ver §3).
5. Si tocaste estimaciones: validar Gantt, ToDo, Kanban y Timesheet.
6. No ejecutar el índice de interesados sin deduplicar y reasignar referencias (§8).
7. No usar `?.`/`??` en el API; en el front (React) sí se permite.
8. No commitear, publicar ni migrar sin pedido explícito.
9. Si tocaste ToDo: ejecutar `DB-20261129-todo-tipo.sql` y probar los 4 filtros y el cambio de categoría.
10. Si tocaste KPI/OKR: probar el informe de programa en modal y PDF con `fechaInforme` anterior y posterior a una medición, y el badge de la lista del alta con valor+fecha.
11. Si tocaste notificaciones: ejecutar el SQL, verificar la campana y el correo con un vencimiento real (incluido un programa con proyectos hijos).