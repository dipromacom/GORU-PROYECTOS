# Checklist de validación manual — plan de mejoras

Ejecutar en dev con `cd api && NODE_ENV=dev node index-goru.js` y `cd front && npm start`.
Usar Consola + Redux DevTools abiertos, un proyecto en estado **Ejecutado** y dos sesiones
(usuario firmante y no firmante).

## Aprobaciones (P0)

- [ ] Abrir Proyecto → Datos Generales → Resumen → **Aprobaciones**. Limpiar consola.
- [ ] Esperar 11 s sin interactuar: la lista sigue visible, no aparece spinner, no salta el scroll.
- [ ] En Redux DevTools, `GET_SOLICITUDES_REQUEST` llega con `background: true`.
- [ ] Cambiar de pestaña del navegador y volver: una sola request, sin parpadeo.
- [ ] Cambiar de ventana/app y volver (focus): una sola request, sin parpadeo.
- [ ] Abrir «Nueva Solicitud de Aprobación»: la lista de solicitudes sigue visible (no aparece el spinner).
- [ ] Votar (aprobar/rechazar): toast OK, estado actualizado sin recargar, scroll conservado y la lista nunca se oculta.
- [ ] Confirmar los refreshes de la saga tras votar (0, 800 y 1500 ms), todos con `background: true`.
- [ ] Solicitar una aprobación desde otro módulo y ver que aparece sin recargar.

## Gantt (P0 / P1)

- [ ] Abrir pestaña Gantt: la consola ya no imprime el array de tareas.
- [ ] Crear y editar una actividad con **Horas estimadas**: el valor se conserva.
- [ ] Cambiar integrantes en el multi-select: los nombres se resuelven bien.
- [ ] No hay errores de `editingId` ni warnings de React.

## Kanban y ToDo

- [ ] Crear tarjeta con horas estimadas, guardar y recargar: el valor persiste.
- [ ] Editar estimación y esperar el refetch: el input se actualiza con el valor del servidor.
- [ ] Consola sin aviso de prop desconocida `clasNamesName`.
- [ ] ToDo: crear/editar tarea con fecha (SingleDatePicker sin prop `style`).

## Pizarra

- [ ] Dibujar, agregar post-it e imagen; pulsar 🗑️ Limpiar: se borra todo y aparece el feedback.
- [ ] Con emulación táctil, deslizar sobre el canvas: sin aviso de `touchstart` no-pasivo.
- [ ] Cambiar de proyecto y volver: se carga la pizarra correcta sin errores.

## Resumen e indicadores (P1)

- [ ] Editar entregable, hito y costo: cada porcentaje se actualiza una sola vez.
- [ ] Observar 30 s: no aparece `Maximum update depth exceeded` ni bucles de dispatch.
- [ ] Programa → sub-pestaña Proyectos del resumen: tabla de riesgos y gráficos OK.
- [ ] Alcance consolidado en modo `PR`: totales se refrescan.

## Batch / Setup Batch (P1)

- [ ] Crear batch: alerta de éxito, sin bucle de `init()`.
- [ ] Entrar a Setup Batch: tabla carga una vez; el alert NO aparece en el primer load, sí tras un mensaje posterior.
- [ ] Activar/desactivar «personalizado»: fila «Agregar opción» con id `C<id>` correcto; sin duplicados.

## Interesados (P1)

- [ ] Matriz: código autogenerado `001`, `002`, … al crear interesados.
- [ ] Asignar rol y verificar autocompletado en Crear-Interesado.
- [ ] Agregar/quitar fechas de no disponibilidad sin errores.

## P2 / limpieza (rápido)

- [ ] LinkTable: expandir fila con subfilas; datos de `Opcion`/`OpcionCustom` correctos.
- [ ] Scrum: AgileIndicators y DocsPanel filtran sin requests infinitos.
- [ ] Encuestas: modal de detalle con tabla y colores igual que antes.
- [ ] Home: enlace externo abre en pestaña nueva; imágenes con `alt` con nombre.
- [ ] Consola global: sin claves duplicadas, props desconocidas ni `React does not recognize`.

## Consola extra (2026-11-28)

- [ ] `/home`: sin avisos de `font-size` / `font-weight`; el enlace externo sigue abriendo en pestaña nueva.
- [ ] `/programs`: sin aviso de `findDOMNode` (se quitó `StrictMode`); puede aparecer `componentWillReceiveProps` de `DateInput` (dev only).
- [ ] Proyecto sin análisis ambiental: no aparece el 404 de `/resultadoAnalisis/:id` ni el 500 de `/analisisAmbiental/:id`; la sección muestra «No hay datos disponibles.».
- [ ] Proyecto con análisis ambiental: la tabla y el enlace del documento siguen funcionando; el botón «Acceder» abre en pestaña nueva.
- [ ] Proyecto → control de cambios: los badges «Impacto» y «Estado» se ven igual y no avisan de `pill`.
- [ ] Proyecto → configuración: el selector de periodo máximo muestra texto aunque el valor guardado sea desconocido.
- [ ] ToDo sin tareas: aparece el icono «No hay tareas» y no se carga la animación remota.
- [ ] Google Docs: pegar/leer enlace, borrar con el borrador y abrir el documento; sin aviso de `value=null`.
- [ ] Scrum → Documentos: cambiar de pestaña del proyecto mientras carga; no aparece el aviso de actualización sobre componente desmontado.
- [ ] Consola global: sin `Saga: Logs enviados...` ni `console.log(data)` del análisis ambiental.
- [ ] Proyecto con campos vacíos en BD: abrir Datos Generales; ningún input/textarea avisa de `value=null` y los valores se ven en blanco.
- [ ] Kanban: el menú «⋮» de cada columna abre «Modificar Estado» / «Quitar Estado» y no avisa de `title` faltante.
- [ ] `/programs` y pestaña Interesados: al cambiar de sub-pestaña no aparece `findDOMNode`; el aviso de `DateInput` es conocido y se ignora.
- [ ] Proyecto 94 (o uno con booleanos en null): abrir Datos Generales; los checks «Pendiente Asignación», «Autorizado para firmas externas» y «Autoridad Control de Cambios» no avisan de `value=null`.
- [ ] Desplegar «Tipo de proyecto»: sin aviso de `key` faltante en las `option`.

## ToDo: categoría y filtros (nuevo 2026-11-29)

- [ ] Ejecutar `api/sql-scripts/DB-20261129-todo-tipo.sql` en cada entorno (las tareas viejas pasan a `General`).
- [ ] Crear una tarea en un proyecto: el formulario muestra Categoría (General por defecto) y la tarjeta el badge correspondiente.
- [ ] Cambiar la categoría desde la tarjeta: se guarda y la lista conserva los filtros activos.
- [ ] Crear un proyecto nuevo con to do: la categoría elegida llega al guardar el proyecto.
- [ ] Filtrar por tipo, por interesado y por prioridad (combinables con estado Abiertas/Cerradas/Todas).
- [ ] Ver el detalle de un interesado: sus tareas muestran la categoría.

## KPI/OKR en beneficios de programa (nuevo 2026-11-29)

- [ ] Abrir un **programa** en planificado/ejecutado → pestaña **Beneficios** con modo edición.
- [ ] Crear un objetivo estratégico y cargar hasta **5 KPI/OKR**: tipo, nombre, meta, sentido (≥/≤), valor actual, fecha y varios responsables (ahora se eligen en un dropdown compacto, no en un select alto).
- [ ] Confirmar que el botón deja de estar disponible al llegar a 5 y que la lista muestra los indicadores con responsables y el badge «Sin medición» / «En progreso» / «Cumplido».
- [ ] Cargar valor + fecha en el alta y confirmar que la lista ya muestra «En progreso» o «Cumplido» (antes quedaba «Sin medición»).
- [ ] En ejecución, registrar una **nueva medición** con fecha y valor; verificar que el badge de estado cambia (Cumplido / En progreso / Sin medición).
- [ ] Generar un **informe de avance** con fecha anterior a la medición: el modal y el PDF muestran los beneficios y el estado «Sin medición» o el valor anterior.
- [ ] Repetir con fecha posterior: el modal y el PDF muestran el último valor y el estado calculado.
- [ ] Confirmar que en un **proyecto normal** (no programa) no aparece la sección de KPI/OKR.

## Notificaciones (nuevo 2026-11-29)

- [ ] Ejecutar `api/sql-scripts/DB-20261129-notificaciones.sql` en cada entorno (o iniciar con `NOTIFICACIONES_JOB=false`).
- [ ] En un proyecto, abrir «Configurar notificaciones» (con permiso `PROYECTO_CONFIG_GEST`): elegir destinatarios del selector (miembros/interesados con correo), frecuencia 6/12/24/48 h y horario; guardar.
- [ ] Verificar que la campana del TopMenu muestra el badge con la cantidad de no leídas y que el dropdown lista título, mensaje, proyecto y fecha.
- [ ] Esperar 30 s sin interacción y cambiar de foco/visibilidad: la campana se actualiza sin spinner, parpadeo ni salto de scroll.
- [ ] Tocar una notificación: se marca como leída y abre el proyecto; «Marcar todas como leídas» deja el badge en cero.
- [ ] Cargar un ToDo/Kanban/Gantt vencido y esperar el ciclo (o llamar `POST /api/notificaciones/procesar`): verificar la notificación en campana y el correo resumen.
- [ ] Repetir en un programa con proyectos hijos y confirmar que los vencimientos de los proyectos hijos aparecen en el resumen del programa.
- [ ] Confirmar que los planes de contingencia (sin fecha) NO generan avisos.

## Verificación estática (ya ejecutada, repetir si se toca algo más)

```bash
cd front && npx eslint src --ext .js        # 0 errores / 0 warnings
cd front && NODE_OPTIONS=--openssl-legacy-provider npm run build
```
