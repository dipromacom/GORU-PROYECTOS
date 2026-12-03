const express = require('express');
const SecurityUtils = require('../utils/security-utils');
const NotificacionController = require('../controllers/notificacion');

const router = express.Router();

router.get('/notificaciones', SecurityUtils.validateToken(NotificacionController.listar));
router.get('/notificaciones/no-leidas', SecurityUtils.validateToken(NotificacionController.contarNoLeidas));
router.put('/notificaciones/leer-todas', SecurityUtils.validateToken(NotificacionController.marcarTodasLeidas));
router.put('/notificaciones/:id/leida', SecurityUtils.validateToken(NotificacionController.marcarLeida));

router.get('/notificaciones/config/:proyectoId', SecurityUtils.validateToken(NotificacionController.obtenerConfig));
router.put('/notificaciones/config/:proyectoId', SecurityUtils.validateToken(NotificacionController.guardarConfig));
router.get('/notificaciones/candidatos/:proyectoId', SecurityUtils.validateToken(NotificacionController.listarCandidatos));

// Para prueba manual / diagnóstico; el job automático la usa internamente.
router.post('/notificaciones/procesar', SecurityUtils.validateToken(NotificacionController.procesar));

module.exports = router;
