const models = require('../models/index');
const notificacionUtils = require('../utils/notificacion-utils');
const logger = require('../logger/logger');
const path = require('path');

const file = path.basename(__filename);
const { Proyecto } = models;

const manejarError = (res, method, error) => {
    logger.error({
        message: error.message,
        source: file,
        method: method,
    });
    return res.status(500).json({
        success: false,
        message: 'Ocurrió un error al procesar la solicitud. Intente nuevamente.',
    });
};

const listar = async (req, res) => {
    try {
        const resultado = await notificacionUtils.listarNotificaciones(req.userPayload.id);
        return res.status(200).json({
            success: true,
            notificaciones: resultado.notificaciones,
            noLeidas: resultado.noLeidas,
        });
    } catch (error) {
        return manejarError(res, 'listar()', error);
    }
};

const contarNoLeidas = async (req, res) => {
    try {
        const count = await notificacionUtils.contarNoLeidas(req.userPayload.id);
        return res.status(200).json({ success: true, count: count });
    } catch (error) {
        return manejarError(res, 'contarNoLeidas()', error);
    }
};

const marcarLeida = async (req, res) => {
    try {
        const ok = await notificacionUtils.marcarLeida(req.params.id, req.userPayload.id);
        if (!ok) {
            return res.status(404).json({ success: false, message: 'Notificación no encontrada.' });
        }
        return res.status(200).json({ success: true });
    } catch (error) {
        return manejarError(res, 'marcarLeida()', error);
    }
};

const marcarTodasLeidas = async (req, res) => {
    try {
        const cantidad = await notificacionUtils.marcarTodasLeidas(req.userPayload.id);
        return res.status(200).json({ success: true, cantidad: cantidad });
    } catch (error) {
        return manejarError(res, 'marcarTodasLeidas()', error);
    }
};

const obtenerConfig = async (req, res) => {
    try {
        const proyectoId = parseInt(req.params.proyectoId, 10);
        if (isNaN(proyectoId)) {
            return res.status(400).json({ success: false, message: 'Proyecto inválido.' });
        }
        const config = await notificacionUtils.obtenerConfig(proyectoId);
        if (!config) {
            return res.status(200).json({
                success: true,
                config: {
                    proyecto_id: proyectoId,
                    activa: false,
                    frecuencia_horas: 24,
                    hora_envio: '08:00',
                    destinatarios: [],
                    ultimo_envio: null,
                },
            });
        }
        return res.status(200).json({ success: true, config: config });
    } catch (error) {
        return manejarError(res, 'obtenerConfig()', error);
    }
};

const guardarConfig = async (req, res) => {
    try {
        const proyectoId = parseInt(req.params.proyectoId, 10);
        if (isNaN(proyectoId)) {
            return res.status(400).json({ success: false, message: 'Proyecto inválido.' });
        }
        const proyecto = await Proyecto.findByPk(proyectoId, { attributes: ['id'] });
        if (!proyecto) {
            return res.status(404).json({ success: false, message: 'Proyecto no encontrado.' });
        }
        const config = await notificacionUtils.guardarConfig(
            proyectoId,
            req.body,
            req.userPayload.id
        );
        return res.status(200).json({ success: true, config: config });
    } catch (error) {
        return manejarError(res, 'guardarConfig()', error);
    }
};

const listarCandidatos = async (req, res) => {
    try {
        const proyectoId = parseInt(req.params.proyectoId, 10);
        if (isNaN(proyectoId)) {
            return res.status(400).json({ success: false, message: 'Proyecto inválido.' });
        }
        const destinatarios = await notificacionUtils.listarCandidatos(proyectoId);
        return res.status(200).json({ success: true, destinatarios: destinatarios });
    } catch (error) {
        return manejarError(res, 'listarCandidatos()', error);
    }
};

const procesar = async (req, res) => {
    try {
        const procesados = await notificacionUtils.procesarNotificaciones();
        return res.status(200).json({ success: true, procesados: procesados });
    } catch (error) {
        return manejarError(res, 'procesar()', error);
    }
};

module.exports = {
    listar,
    contarNoLeidas,
    marcarLeida,
    marcarTodasLeidas,
    obtenerConfig,
    guardarConfig,
    listarCandidatos,
    procesar,
};
