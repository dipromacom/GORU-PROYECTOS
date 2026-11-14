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

Base: `HEAD 24ebaa7`. En este checkout los cambios están **sin commit**: 37 archivos
modificados + 6 nuevos (`git status`). `front/build` no se recompiló. Verificar
`git status` antes de asumir qué está desplegado; `origin/*` puede estar desfasado.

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
| Migraciones | 4 SQL nuevos; ejecutar manualmente. El de interesados queda pendiente de deduplicar. | `api/sql-scripts/DB-20261103-empresa-ia.sql`, `DB-20261108-horas-estimadas-todo-kanban.sql`, `DB-20261108-kanban-color-tarjeta.sql`, `DB-20261108-interesados-email-por-proyecto.sql` |

Validación estática: Babel OK; ESLint 0 errores (solo warnings preexistentes). No se
ejecutó build ni pruebas manuales en este checkout.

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
6. **Deuda React**: `package.json` declara 17.0.2; alinear a 16 antes de publicar. No
   confundir con la prohibición de `?.`/`??`, que aplica solo al API.
7. **Tests**: no hay suite automatizada; validar manualmente los flujos tocados con datos de
   dos proyectos/empresas.

## 9. Archivos clave

- Backend: `api/routes/proyecto.js`, `api/controllers/proyecto.js`, `api/utils/proyecto-utils.js`,
  `api/utils/programa-utils.js`, `api/utils/timesheet-utils.js`, `api/controllers/timesheet.js`,
  `api/models/interesados.js`, `api/utils/interesados-utils.js`,
  `api/controllers/tarea.js`, `api/utils/tareas-utils.js`, `api/models/tarea.js`,
  `api/controllers/kanban.js`, `api/utils/kanban-utils.js`, `api/models/kanbanTask.js`,
  `api/utils/empresa-utils.js`, `api/utils/config-ia-utils.js`,
  `api/controllers/admin-platform.js`, `api/utils/permiso-proyecto-utils.js`.
- Front: `front/src/private/ProyectoDetail.js`, `ProyectoNew.js`, `Proyectos.js`,
  `Timesheet.js`, `AdminPlatform.js`, `front/src/components/programaProyectos/ProgramaProyectos.js`,
  `front/src/components/programaProyectos/AlcanceProgramaConsolidado.js`,
  `front/src/components/GanttChart/GanttChart.js`,
  `front/src/components/todoList/TodoListForm.js`, `front/src/components/todoList/TodoItem.js`,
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