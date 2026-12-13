const TareaUtils = require('../utils/tareas-utils');

const parseFiltrosTarea = (query) => {
    const filtros = query || {};
    const tiposValidos = ['BUG', 'PROBLEMA', 'IMPEDIMENTO', 'GENERAL'];
    const tipoRaw = typeof filtros.tipo === 'string' ? filtros.tipo.toUpperCase() : null;
    return {
        tipo: tipoRaw && tiposValidos.indexOf(tipoRaw) !== -1 ? tipoRaw : null,
        idInteresado: filtros.interesadoId || null,
        prioridad: filtros.prioridad || null
    };
};

const getUndoneTareas = async (req, res) => {
    try {
        const { page, limit, projectId, done } = req.query;

        let parsedDone = null;
        if (done === "true" || done === true) parsedDone = true;
        else if (done === "false" || done === false) parsedDone = false;

        const tareas = await TareaUtils.getTareas(page, limit, {
            proyectoId: projectId,
            isDone: parsedDone,
            ...parseFiltrosTarea(req.query)
        });

        return res.status(201).json({ success: true, data: tareas });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

const getTareasDashboard = async (req, res) => {
    try {
        const { usuarioId } = req.params;
        const { modo, done } = req.query;

        let parsedDone = null;
        if (done === "true") parsedDone = true;
        else if (done === "false") parsedDone = false;

        const tareas = await TareaUtils.getTareasByUser({
            usuarioId,
            modo,
            isDone: parsedDone,
            ...parseFiltrosTarea(req.query)
        });

        return res.status(200).json({ success: true, data: tareas });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

const createTarea = async (req, res) => {
    try {
        const { task } = req.body
        await TareaUtils.createTarea(task)
        const { proyectoId } = task
        const { done } = req.query
        let parsedDone = null
        if (done === "true") parsedDone = true
        else if (done === "false") parsedDone = false
        const tareas = await TareaUtils.getTareas(undefined, undefined, {
            proyectoId: parseInt(proyectoId),
            isDone: parsedDone,
            ...parseFiltrosTarea(req.query)
        })
        return res.status(201).json({ success: true, data: tareas })
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
}

const createTareaBatch = async (req, res) => {
    try {
        const { tasks } = req.body
        let proyectoId = tasks[0].proyectoId
        for (const task of tasks) {
            await TareaUtils.createTarea(task)
        }
        const tareas = await TareaUtils.getTareas(undefined, undefined, {
            proyectoId,
            isDone: false // <--- ¡Esto es lo crucial!
        })
        return res.status(201).json({ success: true, data: tareas })
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
}

const markTaskAsDone = async (req, res) => {
    try {
        const { id } = req.params
        const { closeDate, observacion } = req.body;
        const tareaUpdated = await TareaUtils.tareaDone(id, closeDate, observacion);
        const { proyecto_id } = tareaUpdated
        const { done } = req.query
        let parsedDone = null
        if (done === "true") parsedDone = true
        else if (done === "false") parsedDone = false
        const tareas = await TareaUtils.getTareas(undefined, undefined, {
            proyectoId: proyecto_id,
            isDone: parsedDone,
            ...parseFiltrosTarea(req.query)
        })
        return res.status(201).json({ success: true, data: tareas })
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
}

const updateTareaHorasEstimadas = async (req, res) => {
    try {
        const { id } = req.params;
        const body = req.body || {};
        const horasEstimadas = body.horasEstimadas !== undefined ? body.horasEstimadas : body.horas_estimadas;
        const tareaUpdated = await TareaUtils.updateHorasEstimadas(id, horasEstimadas);
        const { proyecto_id } = tareaUpdated;
        const tareas = await TareaUtils.getTareas(undefined, undefined, {
            proyectoId: proyecto_id,
            isDone: false
        });
        return res.status(200).json({ success: true, data: tareas });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
}

const updateTareaTipo = async (req, res) => {
    try {
        const { id } = req.params;
        const { tipo } = req.body || {};
        const tareaUpdated = await TareaUtils.updateTipoTarea(id, tipo);
        const { done } = req.query;

        let parsedDone = null;
        if (done === "true") parsedDone = true;
        else if (done === "false") parsedDone = false;

        const tareas = await TareaUtils.getTareas(undefined, undefined, {
            proyectoId: tareaUpdated.proyecto_id,
            isDone: parsedDone,
            ...parseFiltrosTarea(req.query)
        });
        return res.status(200).json({ success: true, data: tareas });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

module.exports = {
    getUndoneTareas,
    createTarea,
    createTareaBatch,
    markTaskAsDone,
    updateTareaHorasEstimadas,
    updateTareaTipo,
    getTareasDashboard
}