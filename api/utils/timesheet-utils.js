const { Op } = require('sequelize');
const db = require('../db');
const { TimesheetEntry, GanttTask, Proyecto, Usuario, Persona, UsuarioProyecto, Tarea, KanbanTask, KanbanStatus } = require('../models/index');
const path = require('path');
const file = path.basename(__filename);
const logger = require('../logger/logger');

/**
 * Obtiene la hoja de tiempos para un usuario en un rango de fechas (mes o semana).
 * Trae:
 * 1. Tareas de Gantt asignadas al usuario (donde usuarios_id contiene al usuarioId).
 * 2. Tareas ToDo (tarea) de proyectos donde el usuario participa.
 * 3. Tareas Kanban (kanban_task) de proyectos donde el usuario participa.
 * 4. Entradas de timesheet_entry en el rango de fechas.
 * 5. Esfuerzo asignado, horas totales enviadas y esfuerzo restante por tarea.
 */
const getMyTimesheet = async ({ usuarioId, desde, hasta }) => {
    try {
        const uid = parseInt(usuarioId, 10);

        // 1. IDs de tareas que tienen entradas en borrador en el rango (para no perder tiempos sin enviar)
        const tasksWithDraftInRange = await TimesheetEntry.findAll({
            where: {
                usuario_id: uid,
                fecha: { [Op.between]: [desde, hasta] },
                estado: 'borrador'
            },
            attributes: ['task_id', 'task_type'],
            raw: true
        });
        const draftTaskIds = [...new Set(tasksWithDraftInRange.map(e => e.task_id).filter(Boolean))];

        const allTasks = [];

        // 2. Tareas de Gantt asignadas al usuario
        try {
            const ganttTasks = await GanttTask.findAll({
                where: {
                    [Op.and]: [
                        {
                            [Op.or]: [
                                db.literal(`"gantt_task"."usuarios_id"::jsonb @> '[${uid}]'::jsonb`),
                                db.literal(`"gantt_task"."usuarios_id"::jsonb @> '["${uid}"]'::jsonb`)
                            ]
                        },
                        {
                            // Solapamiento de fechas con el periodo O tiene borradores pendientes en el rango
                            [Op.or]: [
                                // La tarea está activa durante el periodo (solapamiento)
                                {
                                    [Op.and]: [
                                        { start_date: { [Op.lte]: hasta } },
                                        { end_date: { [Op.gte]: desde } }
                                    ]
                                },
                                // O tiene entradas en borrador en el rango (tiempos sin enviar)
                                ...(draftTaskIds.length > 0 ? [{ id: { [Op.in]: draftTaskIds } }] : [])
                            ]
                        }
                    ]
                },
                include: [{
                    model: Proyecto,
                    as: 'Proyecto',
                    attributes: ['id', 'numero', 'nombre', 'modo', 'activo']
                }],
                order: [
                    [{ model: Proyecto, as: 'Proyecto' }, 'nombre', 'ASC'],
                    ['start_date', 'ASC']
                ]
            });

            for (const t of ganttTasks) {
                const json = t.toJSON();
                json.task_type = 'gantt';
                allTasks.push(json);
            }
        } catch (e) {
            logger.error({ message: e.message, source: file, method: "getMyTimesheet()/gantt", params: { usuarioId, desde, hasta } });
        }

        // 3. Tareas ToDo (tarea) de proyectos donde el usuario participa
        try {
            const tareas = await Tarea.findAll({
                include: [{
                    model: Proyecto,
                    as: 'Proyecto',
                    attributes: ['id', 'numero', 'nombre', 'modo', 'activo'],
                    required: true,
                    include: [{
                        model: Usuario,
                        as: 'Usuarios',
                        where: { id: uid },
                        required: true,
                        through: { attributes: [] }
                    }]
                }],
                order: [
                    [{ model: Proyecto, as: 'Proyecto' }, 'nombre', 'ASC'],
                    ['duedate', 'ASC']
                ]
            });

            for (const t of tareas) {
                const json = t.toJSON();
                json.task_type = 'tarea';
                json.name = json.title || json.name || json.description || 'Tarea';
                // Para ToDo/Kanban no hay fechas de gantt; usar duedate/start_date si existen
                if (!json.start_date && json.duedate) json.start_date = json.duedate;
                if (!json.end_date && json.duedate) json.end_date = json.duedate;
                allTasks.push(json);
            }
        } catch (e) {
            logger.error({ message: e.message, source: file, method: "getMyTimesheet()/tarea", params: { usuarioId, desde, hasta } });
        }

        // 4. Tareas Kanban (kanban_task) de proyectos donde el usuario participa
        try {
            const kanbanStatuses = await KanbanStatus.findAll({
                include: [
                    {
                        model: KanbanTask,
                        as: 'tasks',
                        required: false
                    },
                    {
                        model: Proyecto,
                        as: 'Proyecto',
                        attributes: ['id', 'numero', 'nombre', 'modo', 'activo'],
                        required: true,
                        include: [{
                            model: Usuario,
                            as: 'Usuarios',
                            where: { id: uid },
                            required: true,
                            through: { attributes: [] }
                        }]
                    }
                ]
            });

            for (const status of kanbanStatuses) {
                const tasks = status.tasks || [];
                for (const tk of tasks) {
                    const json = tk.toJSON ? tk.toJSON() : tk;
                    json.task_type = 'kanban';
                    json.name = json.content || json.name || 'Tarea Kanban';
                    json.project_id = (status.Proyecto && status.Proyecto.id) || json.project_id;
                    json.Proyecto = status.Proyecto ? (status.Proyecto.toJSON ? status.Proyecto.toJSON() : status.Proyecto) : json.Proyecto;
                    if (!json.start_date && json.deadline) json.start_date = json.deadline;
                    if (!json.end_date && json.deadline) json.end_date = json.deadline;
                    allTasks.push(json);
                }
            }
        } catch (e) {
            logger.error({ message: e.message, source: file, method: "getMyTimesheet()/kanban", params: { usuarioId, desde, hasta } });
        }

        // 3. Entradas de horas existentes en el rango de fechas para el usuario
        const entries = await TimesheetEntry.findAll({
            where: {
                usuario_id: uid,
                fecha: {
                    [Op.between]: [desde, hasta]
                }
            }
        });

        // 4. Obtener todas las horas históricas enviadas (para calcular esfuerzo restante real)
        const taskIds = allTasks.map(t => t.id);
        let historicalEntries = [];
        if (taskIds.length > 0) {
            historicalEntries = await TimesheetEntry.findAll({
                where: {
                    task_id: { [Op.in]: taskIds },
                    estado: 'enviado'
                },
                attributes: ['task_id', 'usuario_id', 'horas']
            });
        }

        // Eliminar duplicados por id+tipo
        const seenTasks = new Set();
        const uniqueTasks = [];
        for (const t of allTasks) {
            const key = `${t.task_type || 'gantt'}:${t.id}`;
            if (!seenTasks.has(key)) {
                seenTasks.add(key);
                uniqueTasks.push(t);
            }
        }

        // 5. Incluir ToDo/Kanban abiertos de todo el ciclo y tareas cerradas solo si
        //    ya tienen registros en el periodo (para no perder tiempos sin enviar).
        const entryTaskIdsSet = new Set((entries || []).map(e => String(e.task_id)));
        const draftTaskIdsSet = new Set((draftTaskIds || []).map(id => String(id)));
        const filteredTasks = [];
        for (const t of uniqueTasks) {
            const tid = String(t.id);
            const tieneEntradas = entryTaskIdsSet.has(tid) || draftTaskIdsSet.has(tid);

            if (t.task_type === 'gantt') {
                const cerradaGantt = t.progress >= 100 || t.status === 'completed';
                if (cerradaGantt && !tieneEntradas) continue;
                filteredTasks.push(t);
                continue;
            }

            const cerrada = t.task_type === 'tarea'
                ? (t.done === true || !!t.closeDate)
                : (!!t.closed_at || !!t.closeDate);

            if (cerrada && !tieneEntradas) continue;
            filteredTasks.push(t);
        }
        const finalTaskList = filteredTasks;

        // Mapear esfuerzo por tarea
        const taskList = finalTaskList.map(task => {
            const taskData = { ...task };
            const asignados = Array.isArray(taskData.usuarios_id) ? taskData.usuarios_id : [];
            const cantAsignados = asignados.length > 0 ? asignados.length : 1;

            // Esfuerzo total: horas_estimadas si existen; en Gantt, duration * 8.
            // ToDo/Kanban sin estimación quedan como "sin esfuerzo" en lugar de inventar 8 h.
            const tieneHorasEstimadas = taskData.horas_estimadas !== null &&
                taskData.horas_estimadas !== undefined &&
                taskData.horas_estimadas !== '' &&
                !isNaN(parseFloat(taskData.horas_estimadas));
            const esGantt = taskData.task_type === 'gantt';
            let esfuerzoTotalTarea = null;
            if (tieneHorasEstimadas) {
                esfuerzoTotalTarea = parseFloat(taskData.horas_estimadas);
            } else if (esGantt) {
                esfuerzoTotalTarea = (taskData.duration || 1) * 8;
            }

            // Para ToDo/Kanban, si no hay asignación múltiple en gantt, asignar esfuerzo completo al usuario
            let esfuerzoAsignadoUsuario = null;
            if (esfuerzoTotalTarea !== null) {
                if ((taskData.task_type === 'tarea' || taskData.task_type === 'kanban') && cantAsignados <= 1) {
                    esfuerzoAsignadoUsuario = parseFloat(esfuerzoTotalTarea.toFixed(2));
                } else {
                    esfuerzoAsignadoUsuario = parseFloat((esfuerzoTotalTarea / cantAsignados).toFixed(2));
                }
            }

            // Horas totales que este usuario ya envió en esta tarea históricamente
            const horasEnviadasUsuario = historicalEntries
                .filter(e => e.task_id === taskData.id && e.usuario_id === uid)
                .reduce((sum, e) => sum + parseFloat(e.horas || 0), 0);

            // Horas totales que TODOS los usuarios han enviado en la tarea
            const horasEnviadasTotales = historicalEntries
                .filter(e => e.task_id === taskData.id)
                .reduce((sum, e) => sum + parseFloat(e.horas || 0), 0);

            // Esfuerzo restante para este usuario (null si no hay estimación)
            const esfuerzoRestante = esfuerzoAsignadoUsuario === null
                ? null
                : Math.max(0, parseFloat((esfuerzoAsignadoUsuario - horasEnviadasUsuario).toFixed(2)));

            return {
                ...taskData,
                esfuerzoTotalTarea,
                esfuerzoAsignadoUsuario,
                horasEnviadasUsuario,
                horasEnviadasTotales,
                esfuerzoRestante
            };
        });

        return {
            tasks: taskList,
            entries: entries.map(e => e.toJSON())
        };
    } catch (error) {
        logger.error({
            message: error.message,
            source: file,
            method: "getMyTimesheet()",
            params: { usuarioId, desde, hasta }
        });
        throw error;
    }
};

/**
 * Obtiene las tareas Gantt de un proyecto (para el registro de tiempo desde
 * cualquier vista). Si se indica usuarioId, filtra las tareas donde ese
 * usuario está asignado. Punto 19 del plan.
 */
const getTareasParaRegistro = async ({ proyectoId, usuarioId }) => {
    try {
        const pid = parseInt(proyectoId, 10);
        if (isNaN(pid)) return { tasks: [] };

        const result = [];

        // 1) Tareas Gantt asignadas al usuario
        const ganttWhere = { project_id: pid };
        if (usuarioId) {
            const uid = parseInt(usuarioId, 10);
            if (!isNaN(uid)) {
                ganttWhere[Op.and] = [
                    db.literal(`"gantt_task"."usuarios_id"::jsonb @> '[${uid}]'::jsonb`),
                    db.literal(`"gantt_task"."usuarios_id"::jsonb @> '["${uid}"]'::jsonb`)
                ];
            }
        }

        try {
            const ganttTasks = await GanttTask.findAll({
                where: ganttWhere,
                attributes: ['id', 'name', 'start_date', 'end_date', 'duration', 'horas_estimadas', 'progress', 'status', 'type', 'parent_id', 'usuarios_id'],
                include: [{
                    model: Proyecto,
                    as: 'Proyecto',
                    attributes: ['id', 'nombre']
                }],
                order: [
                    ['start_date', 'ASC'],
                    ['name', 'ASC']
                ]
            });

            for (const t of ganttTasks) {
                const json = t.toJSON();
                json.task_type = 'gantt';
                result.push(json);
            }
        } catch (e) {
            logger.error({ message: e.message, source: file, method: "getTareasParaRegistro()/gantt", params: { proyectoId, usuarioId } });
        }

        // 2) Tareas ToDo (tarea) del proyecto para usuarios asignados al proyecto
        try {
            const tareaWhere = { proyecto_id: pid };
            const tareas = await Tarea.findAll({
                where: tareaWhere,
                include: [{
                    model: Proyecto,
                    as: 'Proyecto',
                    attributes: ['id', 'nombre'],
                    required: true,
                    include: usuarioId ? [{
                        model: Usuario,
                        as: 'Usuarios',
                        where: { id: parseInt(usuarioId, 10) },
                        required: true,
                        through: { attributes: [] }
                    }] : []
                }],
                order: [['duedate', 'ASC'], ['title', 'ASC']]
            });

            for (const t of tareas) {
                const json = t.toJSON();
                json.task_type = 'tarea';
                json.name = json.title || json.name || json.description || 'Tarea';
                json.id = json.id;
                if (!json.project_id && json.Proyecto && json.Proyecto.id) json.project_id = json.Proyecto.id;
                if (!json.start_date && json.duedate) json.start_date = json.duedate;
                if (!json.end_date && json.duedate) json.end_date = json.duedate;
                result.push(json);
            }
        } catch (e) {
            logger.error({ message: e.message, source: file, method: "getTareasParaRegistro()/tarea", params: { proyectoId, usuarioId } });
        }

        // 3) Tareas Kanban (kanban_task) del proyecto para usuarios asignados al proyecto
        try {
            const kanbanStatuses = await KanbanStatus.findAll({
                where: { project_id: pid },
                include: [
                    {
                        model: KanbanTask,
                        as: 'tasks',
                        required: false
                    },
                    {
                        model: Proyecto,
                        as: 'Proyecto',
                        attributes: ['id', 'nombre'],
                        required: true,
                        include: usuarioId ? [{
                            model: Usuario,
                            as: 'Usuarios',
                            where: { id: parseInt(usuarioId, 10) },
                            required: true,
                            through: { attributes: [] }
                        }] : []
                    }
                ]
            });

            for (const status of kanbanStatuses) {
                const tasks = status.tasks || [];
                for (const tk of tasks) {
                    const json = tk.toJSON ? tk.toJSON() : tk;
                    json.task_type = 'kanban';
                    json.name = json.content || json.name || 'Tarea Kanban';
                    json.project_id = pid;
                    json.Proyecto = status.Proyecto ? (status.Proyecto.toJSON ? status.Proyecto.toJSON() : status.Proyecto) : undefined;
                    if (!json.start_date && json.deadline) json.start_date = json.deadline;
                    if (!json.end_date && json.deadline) json.end_date = json.deadline;
                    result.push(json);
                }
            }
        } catch (e) {
            logger.error({ message: e.message, source: file, method: "getTareasParaRegistro()/kanban", params: { proyectoId, usuarioId } });
        }

        // Ocultar actividades cerradas o completadas para nuevos registros
        const abiertas = result.filter((t) => {
            if (!t) return false;
            if (t.task_type === 'gantt') return !(t.progress >= 100 || t.status === 'completed');
            if (t.task_type === 'tarea') return !(t.done === true || !!t.closeDate);
            return !(t.closed_at || t.closeDate);
        });

        // Eliminar duplicados por id+tipo si los hubiera
        const seen = new Set();
        const unique = [];
        for (const r of abiertas) {
            const key = `${r.task_type || 'gantt'}:${r.id}`;
            if (!seen.has(key)) {
                seen.add(key);
                unique.push(r);
            }
        }

        return { tasks: unique };
    } catch (error) {
        logger.error({
            message: error.message,
            source: file,
            method: "getTareasParaRegistro()",
            params: { proyectoId, usuarioId }
        });
        throw error;
    }
};

/**
 * Guarda entradas de tiempos (en modo borrador).
 * Payload: { entries: [{ task_id, project_id, fecha, horas }] }
 * Si se indica registroParaUsuarioId, las horas se imputan a ese usuario
 * (el llamante debe contar con permiso de gestión; lo valida el controller).
 */
const saveTimesheet = async ({ usuarioId, entries, registroParaUsuarioId }) => {
    const transaction = await db.transaction();
    try {
        const uid = parseInt(registroParaUsuarioId || usuarioId, 10);
        const results = [];

        for (const item of entries) {
            const horas = parseFloat(item.horas || 0);

            // Si las horas son 0 o vacías y ya existe borrador, eliminar o poner en 0
            if (horas <= 0) {
                await TimesheetEntry.destroy({
                    where: {
                        usuario_id: uid,
                        task_id: item.task_id,
                        fecha: item.fecha,
                        estado: 'borrador' // Solo eliminar si está en borrador
                    },
                    transaction
                });
                continue;
            }

            // Verificar si ya está enviado para no sobreescribir
            const existing = await TimesheetEntry.findOne({
                where: {
                    usuario_id: uid,
                    task_id: item.task_id,
                    fecha: item.fecha
                },
                transaction
            });

            if (existing && existing.estado === 'enviado') {
                // No se puede modificar una entrada ya enviada
                continue;
            }

            const [entry] = await TimesheetEntry.upsert({
                id: existing ? existing.id : undefined,
                usuario_id: uid,
                project_id: parseInt(item.project_id, 10),
                task_id: item.task_id,
                task_type: item.task_type || (existing && existing.task_type) || 'gantt',
                fecha: item.fecha,
                horas: horas,
                estado: 'borrador',
                updated_at: new Date()
            }, { transaction });

            results.push(entry);
        }

        await transaction.commit();
        return { success: true, count: results.length };
    } catch (error) {
        await transaction.rollback();
        logger.error({
            message: error.message,
            source: file,
            method: "saveTimesheet()",
            params: { usuarioId, entryCount: entries && entries.length }
        });
        throw error;
    }
};

/**
 * Envía las horas del periodo (cambia estado a 'enviado', bloquea y actualiza progreso en Gantt)
 * Payload: { desde, hasta, entries }
 */
const submitTimesheet = async ({ usuarioId, desde, hasta, entries }) => {
    const transaction = await db.transaction();
    try {
        const uid = parseInt(usuarioId, 10);
        const now = new Date();

        // 1. Si se enviaron nuevas entradas en el request, guardarlas primero
        if (Array.isArray(entries) && entries.length > 0) {
            for (const item of entries) {
                const horas = parseFloat(item.horas || 0);
                if (horas > 0) {
                    const existing = await TimesheetEntry.findOne({
                        where: {
                            usuario_id: uid,
                            task_id: item.task_id,
                            fecha: item.fecha
                        },
                        transaction
                    });

                    if (!existing || existing.estado !== 'enviado') {
                        await TimesheetEntry.upsert({
                            id: existing ? existing.id : undefined,
                            usuario_id: uid,
                            project_id: parseInt(item.project_id, 10),
                            task_id: item.task_id,
                            task_type: item.task_type || (existing && existing.task_type) || 'gantt',
                            fecha: item.fecha,
                            horas: horas,
                            estado: 'enviado',
                            fecha_envio: now,
                            updated_at: now
                        }, { transaction });
                    }
                }
            }
        }

        // 2. Pasar todas las entradas borrador del usuario en el rango a 'enviado'
        await TimesheetEntry.update({
            estado: 'enviado',
            fecha_envio: now,
            updated_at: now
        }, {
            where: {
                usuario_id: uid,
                fecha: {
                    [Op.between]: [desde, hasta]
                },
                estado: 'borrador'
            },
            transaction
        });

        // 3. Recalcular el % de avance de todas las tareas afectadas
        const affectedEntries = await TimesheetEntry.findAll({
            where: {
                usuario_id: uid,
                fecha: {
                    [Op.between]: [desde, hasta]
                }
            },
            attributes: ['task_id', 'project_id'],
            transaction
        });

        const affectedTaskIds = [...new Set(affectedEntries.map(e => e.task_id))];

        for (const taskId of affectedTaskIds) {
            const task = await GanttTask.findByPk(taskId, { transaction });
            if (!task) continue;

            // Total horas enviadas para la tarea
            const totalHorasEnviadas = await TimesheetEntry.sum('horas', {
                where: {
                    task_id: taskId,
                    estado: 'enviado'
                },
                transaction
            }) || 0;

            const duration = task.duration || 1;
            const esfuerzoTotalTarea = task.horas_estimadas !== null && task.horas_estimadas !== undefined
                ? parseFloat(task.horas_estimadas)
                : duration * 8;

            let nuevoProgreso = 0;
            if (esfuerzoTotalTarea > 0) {
                nuevoProgreso = Math.min(100, Math.round((totalHorasEnviadas / esfuerzoTotalTarea) * 100));
            }

            await GanttTask.update({
                progress: nuevoProgreso,
                status: nuevoProgreso >= 100 ? 'completed' : nuevoProgreso > 0 ? 'in_progress' : 'pending',
                updated_at: now
            }, {
                where: { id: taskId },
                transaction
            });
        }

        await transaction.commit();
        return { success: true, tasksUpdated: affectedTaskIds.length };
    } catch (error) {
        await transaction.rollback();
        logger.error({
            message: error.message,
            source: file,
            method: "submitTimesheet()",
            params: { usuarioId, desde, hasta }
        });
        throw error;
    }
};

/**
 * Reporte de horas por persona/día para uno o varios proyectos (o un programa).
 * Agrega las entradas de timesheet_entry agrupando por (usuario, proyecto, fecha)
 * y las devuelve listas para armar una tabla pivot (persona x día).
 * Punto 20 del plan: "vista horas interesados por día".
 */
const getHorasPersonas = async ({ proyectoIds = [], desde, hasta }) => {
    try {
        const ids = proyectoIds
            .map(id => parseInt(id, 10))
            .filter(id => !isNaN(id) && id > 0);

        if (ids.length === 0) return { rows: [] };

        const entries = await TimesheetEntry.findAll({
            where: {
                project_id: { [Op.in]: ids },
                fecha: { [Op.between]: [desde, hasta] }
            },
            include: [
                {
                    model: Proyecto,
                    as: 'Proyecto',
                    attributes: ['id', 'numero', 'nombre']
                },
                {
                    model: Usuario,
                    as: 'Usuario',
                    attributes: ['id', 'username'],
                    include: [{
                        model: Persona,
                        as: 'Persona',
                        attributes: ['nombre', 'apellido']
                    }]
                }
            ],
            order: [
                [{ model: Usuario, as: 'Usuario' }, { model: Persona, as: 'Persona' }, 'nombre', 'ASC'],
                [{ model: Proyecto, as: 'Proyecto' }, 'nombre', 'ASC'],
                ['fecha', 'ASC']
            ]
        });

        // Agregar horas por (usuario, proyecto, fecha)
        const rows = [];
        const index = {};
        for (const entry of entries) {
            const json = entry.toJSON();
            const usuario = json.Usuario || {};
            const persona = usuario.Persona || {};
            const proyecto = json.Proyecto || {};
            const usuarioId = json.usuario_id;
            const projectId = json.project_id;
            const fechaStr = json.fecha; // DATEONLY -> 'YYYY-MM-DD'
            const key = `${usuarioId}|${projectId}|${fechaStr}`;

            if (!index[key]) {
                const nombre = `${persona.nombre || ''} ${persona.apellido || ''}`.trim() || usuario.username || `Usuario ${usuarioId}`;
                index[key] = {
                    usuario_id: usuarioId,
                    usuario_nombre: nombre,
                    correo: usuario.username || '',
                    project_id: projectId,
                    proyecto_nombre: proyecto.nombre || `Proyecto #${projectId}`,
                    fecha: fechaStr,
                    horas: 0
                };
                rows.push(index[key]);
            }
            index[key].horas += parseFloat(json.horas || 0);
        }

        // Redondear a 2 decimales
        rows.forEach(r => { r.horas = parseFloat(r.horas.toFixed(2)); });

        return { rows };
    } catch (error) {
        logger.error({
            message: error.message,
            source: file,
            method: "getHorasPersonas()",
            params: { proyectoIds, desde, hasta }
        });
        throw error;
    }
};

module.exports = {
    getMyTimesheet,
    saveTimesheet,
    submitTimesheet,
    getHorasPersonas,
    getTareasParaRegistro
};
