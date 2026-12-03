const { Op } = require('sequelize');

const {
    Tarea, Proyecto, Usuario
} = require('../models/index')


const logger = require('../logger/logger');

const TIPOS_TODO_VALIDOS = ['BUG', 'PROBLEMA', 'IMPEDIMENTO', 'GENERAL'];

function normalizarTipoTodo(tipo) {
    if (typeof tipo === 'string' && TIPOS_TODO_VALIDOS.indexOf(tipo.toUpperCase()) !== -1) {
        return tipo.toUpperCase();
    }
    return 'GENERAL';
}

async function getTareas(page = 1, limit = 100, { proyectoId, isDone = null, dueDate, tipo, idInteresado, prioridad }) {
    try {
        const offset = (page - 1) * limit;

        const filter = {};
        if (isDone === true || isDone === false) {
            filter.done = isDone;
        }

        if (proyectoId) filter.proyecto_id = proyectoId;

        if (tipo && TIPOS_TODO_VALIDOS.indexOf(tipo) !== -1) {
            filter.tipo = tipo;
        }

        if (idInteresado) {
            filter.id_interesado = idInteresado;
        }

        if (prioridad) {
            filter.prioridad = prioridad;
        }

        if (dueDate) {
            filter.duedate = {
                [Op.gte]: dueDate ? new Date(dueDate) : new Date()
            };
        }

        const result = await Tarea.findAndCountAll({
            where: filter,
            limit: limit,
            offset: offset,
            order: [["duedate", "ASC"]],
        });

        return {
            total: result.count,
            totalPages: Math.ceil(result.count / limit),
            currentPage: page,
            tareas: result.rows,
        };
    } catch (error) {
        console.error("Error fetching tareas:", error);
        throw error;
    }
}

async function getTareasByUser({ usuarioId, modo, isDone = null, tipo, idInteresado, prioridad }) {
    try {
        const filter = {};
        if (isDone !== null) filter.done = isDone;

        if (tipo && TIPOS_TODO_VALIDOS.indexOf(tipo) !== -1) {
            filter.tipo = tipo;
        }

        if (idInteresado) {
            filter.id_interesado = idInteresado;
        }

        if (prioridad) {
            filter.prioridad = prioridad;
        }

        return await Tarea.findAll({
            where: filter,
            include: [{
                model: Proyecto,
                as: 'Proyecto', // Asegúrate que el modelo Tarea tenga: Tarea.belongsTo(Proyecto)
                where: { modo: modo },
                required: true,
                include: [{
                    model: Usuario,
                    as: 'Usuarios',
                    where: { id: usuarioId },
                    required: true,
                    through: { attributes: [] }
                }]
            }],
            order: [["duedate", "ASC"]]
        });
    } catch (error) {
        console.error("Error en getTareasByUser:", error);
        throw error;
    }
}

async function createTarea({ id, title, description, prioridad, tipo, label, dueDate, proyectoId, interesadoName, interesadoId, horasEstimadas, horas_estimadas }) {
    try {
        const horasRaw = horasEstimadas !== undefined ? horasEstimadas : horas_estimadas;
        const horas = horasRaw === null || horasRaw === undefined || horasRaw === '' || isNaN(parseFloat(horasRaw))
            ? null
            : parseFloat(horasRaw);
        const created = await Tarea.create({
            proyecto_id: proyectoId,
            id,
            description,
            title,
            prioridad,
            tipo: normalizarTipoTodo(tipo),
            label,
            interesado: interesadoName,
            id_interesado: parseInt(interesadoId),
            done: false,
            duedate: dueDate,
            horas_estimadas: horas
        })
        return created
    } catch (error) {
        throw error
    }
}

async function tareaDone(id, closeDate, observacion) {
    try {
        const [updated] = await Tarea.update(
            {
                done: true,
                closeDate: closeDate ? new Date(closeDate) : new Date(),
                observacion: observacion || null
            },
            { where: { id }, returning: true }
        );

        if (!updated) {
            throw new Error("Tarea no encontrada o no se pudo actualizar");
        }

        const tarea = await Tarea.findByPk(id);
        return tarea;
    } catch (error) {
        throw error;
    }
}

async function updateHorasEstimadas(id, horasEstimadas) {
    try {
        const horas = horasEstimadas === null || horasEstimadas === undefined || horasEstimadas === '' || isNaN(parseFloat(horasEstimadas))
            ? null
            : parseFloat(horasEstimadas);
        const [updated] = await Tarea.update(
            { horas_estimadas: horas },
            { where: { id } }
        );
        if (!updated) {
            throw new Error("Tarea no encontrada o no se pudo actualizar");
        }
        return await Tarea.findByPk(id);
    } catch (error) {
        throw error;
    }
}

async function updateTipoTarea(id, tipo) {
    try {
        const [updated] = await Tarea.update(
            { tipo: normalizarTipoTodo(tipo) },
            { where: { id } }
        );
        if (!updated) {
            throw new Error("Tarea no encontrada o no se pudo actualizar");
        }
        return await Tarea.findByPk(id);
    } catch (error) {
        throw error;
    }
}

module.exports = {
    getTareas,
    createTarea,
    tareaDone,
    getTareasByUser,
    updateHorasEstimadas,
    updateTipoTarea
}