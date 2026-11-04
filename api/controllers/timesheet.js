const TimesheetUtils = require('../utils/timesheet-utils');
const { Proyecto } = require('../models/index');
const {
    P,
    getNombresPermisoUsuarioProyecto,
    usuarioTienePermiso,
    assertMiembroProyecto,
} = require('../utils/permiso-proyecto-utils');
const path = require('path');
const file = path.basename(__filename);
const logger = require('../logger/logger');

const CLAVES_GESTION_TIEMPO = [
    P.GANTT_GEST,
    P.TODO_GEST,
    P.KANBAN_GEST,
    P.SCRUM_GEST,
    P.PIZARRA_GEST,
];

/**
 * ¿El llamante puede registrar tiempo de otro usuario en el proyecto?
 * El creador del proyecto tiene todos los permisos; el resto debe tener
 * al menos una clave de gestión (Gantt/ToDo/Kanban/Scrum/Pizarra).
 */
const puedeRegistrarTiempoPara = async (callerId, proyectoId) => {
    const pid = parseInt(proyectoId, 10);
    const uid = parseInt(callerId, 10);
    if (isNaN(pid) || isNaN(uid)) return false;

    const ctx = await getNombresPermisoUsuarioProyecto(uid, pid);
    if (!ctx.ok) return false;

    return CLAVES_GESTION_TIEMPO.some((clave) => usuarioTienePermiso(ctx.nombres, clave));
};

const getMyTimesheet = async (req, res) => {
    try {
        const usuarioId = req.userPayload.id;
        const { desde, hasta } = req.query;

        if (!desde || !hasta) {
            return res.status(400).json({
                success: false,
                message: 'Se requieren los parámetros desde y hasta (YYYY-MM-DD)'
            });
        }

        const data = await TimesheetUtils.getMyTimesheet({
            usuarioId,
            desde,
            hasta
        });

        return res.status(200).json({
            success: true,
            data
        });
    } catch (error) {
        logger.error({
            message: error.message,
            source: file,
            method: "getMyTimesheet",
            params: req.query
        });
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

const saveTimesheet = async (req, res) => {
    try {
        const usuarioId = req.userPayload.id;
        const { entries, registroParaUsuarioId } = req.body;

        if (!Array.isArray(entries)) {
            return res.status(400).json({
                success: false,
                message: 'entries debe ser un arreglo'
            });
        }

        // Registro de tiempo para otro usuario (Punto 19): solo quien gestiona el proyecto
        let targetId = null;
        if (registroParaUsuarioId) {
            targetId = parseInt(registroParaUsuarioId, 10);
            if (isNaN(targetId)) {
                return res.status(400).json({
                    success: false,
                    message: 'registroParaUsuarioId inválido'
                });
            }

            const proyectoId = entries[0] && entries[0].project_id;
            if (targetId !== usuarioId) {
                const puede = await puedeRegistrarTiempoPara(usuarioId, proyectoId);
                if (!puede) {
                    return res.status(403).json({
                        success: false,
                        message: 'No tiene permiso para registrar tiempo de otro usuario.'
                    });
                }
            }
        }

        if (Array.isArray(entries)) {
            for (const e of entries) {
                if (!e.task_type) e.task_type = 'gantt';
            }
        }

        const result = await TimesheetUtils.saveTimesheet({
            usuarioId,
            entries,
            registroParaUsuarioId: targetId && targetId !== usuarioId ? targetId : undefined
        });

        return res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        logger.error({
            message: error.message,
            source: file,
            method: "saveTimesheet",
            params: { hasRegistroPara: Boolean(req.body && req.body.registroParaUsuarioId) }
        });
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

const submitTimesheet = async (req, res) => {
    try {
        const usuarioId = req.userPayload.id;
        const { desde, hasta, entries } = req.body;

        if (!desde || !hasta) {
            return res.status(400).json({
                success: false,
                message: 'Se requieren desde y hasta'
            });
        }

        if (Array.isArray(entries)) {
            for (const e of entries) {
                if (!e.task_type) e.task_type = 'gantt';
            }
        }

        const result = await TimesheetUtils.submitTimesheet({
            usuarioId,
            desde,
            hasta,
            entries
        });

        return res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        logger.error({
            message: error.message,
            source: file,
            method: "submitTimesheet",
            params: req.body
        });
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

/**
 * GET /timesheet/horas
 * Reporte de horas por persona/día. Query: desde, hasta (obligatorios) y
 * uno de: proyectoId (único), proyectoIds (lista separada por comas) o programaId.
 * Punto 20 + 21 del plan.
 */
const getHoras = async (req, res) => {
    try {
        const { desde, hasta, proyectoId, proyectoIds, programaId } = req.query;

        if (!desde || !hasta) {
            return res.status(400).json({
                success: false,
                message: 'Se requieren los parámetros desde y hasta (YYYY-MM-DD)'
            });
        }

        let ids = [];
        if (programaId) {
            const hijos = await Proyecto.findAll({
                where: { programa_id: parseInt(programaId, 10) },
                attributes: ['id'],
                raw: true
            });
            ids = hijos.map(h => h.id);
        } else if (proyectoIds) {
            ids = String(proyectoIds).split(',').map(s => parseInt(s, 10)).filter(n => !isNaN(n) && n > 0);
        } else if (proyectoId) {
            ids = [parseInt(proyectoId, 10)];
        }

        if (ids.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Debe indicar proyectoId, proyectoIds o programaId'
            });
        }

        const data = await TimesheetUtils.getHorasPersonas({ proyectoIds: ids, desde, hasta });

        return res.status(200).json({
            success: true,
            data
        });
    } catch (error) {
        logger.error({
            message: error.message,
            source: file,
            method: "getHoras",
            params: req.query
        });
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

/**
 * GET /timesheet/tareas
 * Tareas Gantt de un proyecto para el selector de actividad del registro de
 * tiempo reutilizable. Query: proyectoId (obligatorio), usuarioId (opcional).
 * Punto 19 del plan.
 */
const getTareas = async (req, res) => {
    try {
        const usuarioId = req.userPayload.id;
        const { proyectoId, usuarioId: targetUserId } = req.query;

        if (!proyectoId) {
            return res.status(400).json({
                success: false,
                message: 'Se requiere el parámetro proyectoId'
            });
        }

        const esMiembro = await assertMiembroProyecto(res, usuarioId, proyectoId);
        if (!esMiembro) return;

        const data = await TimesheetUtils.getTareasParaRegistro({
            proyectoId,
            usuarioId: targetUserId || undefined
        });

        return res.status(200).json({
            success: true,
            data
        });
    } catch (error) {
        logger.error({
            message: error.message,
            source: file,
            method: "getTareas",
            params: req.query
        });
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    getMyTimesheet,
    saveTimesheet,
    submitTimesheet,
    getHoras,
    getTareas
};
