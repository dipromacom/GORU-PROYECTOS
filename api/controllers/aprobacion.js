const AprobacionUtils = require('../utils/aprobacion-utils');
const logger = require('../logger/logger');
const path = require('path');
const file = path.basename(__filename);

/**
 * GET /api/proyecto/:proyectoId/aprobaciones/candidatos
 */
const getCandidatos = async (req, res) => {
    const { proyectoId } = req.params;
    try {
        const candidatos = await AprobacionUtils.getAprobadoresCandidatos(proyectoId);
        return res.status(200).json({ success: true, data: candidatos });
    } catch (error) {
        logger.error({
            message: error.message,
            source: file,
            method: 'getCandidatos()',
            params: req.params,
        });
        const status = error.statusCode || 500;
        return res.status(status).json({ success: false, message: error.message });
    }
};

/**
 * GET /api/proyecto/:proyectoId/aprobaciones
 */
const getSolicitudesProyecto = async (req, res) => {
    const { proyectoId } = req.params;
    try {
        const solicitudes = await AprobacionUtils.getSolicitudesByProyecto(proyectoId);
        return res.status(200).json({ success: true, data: solicitudes });
    } catch (error) {
        logger.error({
            message: error.message,
            source: file,
            method: 'getSolicitudesProyecto()',
            params: req.params,
        });
        const status = error.statusCode || 500;
        return res.status(status).json({ success: false, message: error.message });
    }
};

/**
 * GET /api/proyecto/:proyectoId/aprobaciones/bloqueo/:moduloTipo
 */
const getEstadoBloqueo = async (req, res) => {
    const { proyectoId, moduloTipo } = req.params;
    const { referenciaId } = req.query;
    try {
        const estado = await AprobacionUtils.getEstadoBloqueoModulo(proyectoId, moduloTipo, referenciaId);
        return res.status(200).json({ success: true, data: estado });
    } catch (error) {
        logger.error({
            message: error.message,
            source: file,
            method: 'getEstadoBloqueo()',
            params: { ...req.params, ...req.query },
        });
        const status = error.statusCode || 500;
        return res.status(status).json({ success: false, message: error.message });
    }
};

/**
 * POST /api/proyecto/:proyectoId/aprobaciones
 */
const createSolicitud = async (req, res) => {
    const { proyectoId } = req.params;
    const solicitanteId = req.userPayload && req.userPayload.id;
    const { moduloTipo, referenciaId, titulo, descripcion, firmantesIds, snapshotData } = req.body;

    try {
        if (!solicitanteId) {
            return res.status(401).json({ success: false, message: 'Usuario no autenticado.' });
        }
        if (!moduloTipo || !titulo) {
            return res.status(400).json({ success: false, message: 'El módulo y título son requeridos.' });
        }

        const solicitud = await AprobacionUtils.crearSolicitudAprobacion({
            proyectoId: Number(proyectoId),
            solicitanteId: Number(solicitanteId),
            moduloTipo,
            referenciaId,
            titulo,
            descripcion,
            firmantesIds,
            snapshotData
        });

        return res.status(201).json({ success: true, data: solicitud });
    } catch (error) {
        logger.error({
            message: error.message,
            source: file,
            method: 'createSolicitud()',
            params: { ...req.params, ...req.body },
        });
        const status = error.statusCode || 500;
        return res.status(status).json({ success: false, message: error.message });
    }
};

/**
 * POST /api/proyecto/aprobaciones/:solicitudId/votar
 */
const emitirVoto = async (req, res) => {
    const { solicitudId } = req.params;
    const usuarioId = req.userPayload && req.userPayload.id;
    const { voto, comentario } = req.body;

    try {
        if (!usuarioId) {
            return res.status(401).json({ success: false, message: 'Usuario no autenticado.' });
        }

        const solicitud = await AprobacionUtils.emitirVotoAprobacion({
            solicitudId: Number(solicitudId),
            usuarioId: Number(usuarioId),
            voto,
            comentario
        });

        return res.status(200).json({ success: true, data: solicitud });
    } catch (error) {
        logger.error({
            message: error.message,
            source: file,
            method: 'emitirVoto()',
            params: { ...req.params, ...req.body },
        });
        const status = error.statusCode || 500;
        return res.status(status).json({ success: false, message: error.message });
    }
};

module.exports = {
    getCandidatos,
    getSolicitudesProyecto,
    getEstadoBloqueo,
    createSolicitud,
    emitirVoto
};
