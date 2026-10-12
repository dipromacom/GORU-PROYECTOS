const express = require('express');
const SecurityUtils = require('../utils/security-utils');
const AdminPlatformController = require('../controllers/admin-platform');
const MadurezDireccionController = require('../controllers/madurez-direccion-proyectos');

const router = express.Router();

router.get('/admin/colaboradores-proyecto-config', SecurityUtils.validateToken(AdminPlatformController.getColaboradoresProyectoConfig));
router.put('/admin/colaboradores-proyecto-config', SecurityUtils.validateToken(AdminPlatformController.putColaboradoresProyectoConfig));

router.get('/admin/sesion-timeout-config', SecurityUtils.validateToken(AdminPlatformController.getSesionTimeoutConfig));
router.put('/admin/sesion-timeout-config', SecurityUtils.validateToken(AdminPlatformController.putSesionTimeoutConfig));

// Configuración global del asistente de IA (Punto 15)
router.get('/config-ia', SecurityUtils.validateToken(AdminPlatformController.getConfigIaPublica));
router.get('/admin/config-ia', SecurityUtils.validateToken(AdminPlatformController.getConfigIa));
router.put('/admin/config-ia', SecurityUtils.validateToken(AdminPlatformController.putConfigIa));


router.get('/admin/usuarios', SecurityUtils.validateToken(AdminPlatformController.listUsuarios));
router.patch('/admin/usuarios/:id/tipo-licencia', SecurityUtils.validateToken(AdminPlatformController.patchUsuarioTipoLicencia));
router.patch('/admin/usuarios/:id/empresa', SecurityUtils.validateToken(AdminPlatformController.patchUsuarioEmpresa));
router.patch('/admin/usuarios/:id/fecha-limite', SecurityUtils.validateToken(AdminPlatformController.patchUsuarioFechaLimite));
router.delete('/admin/usuarios/:id', SecurityUtils.validateToken(AdminPlatformController.deleteUsuario));
router.post('/admin/empresas', SecurityUtils.validateToken(AdminPlatformController.createEmpresa));
router.put('/admin/empresas/:id', SecurityUtils.validateToken(AdminPlatformController.updateEmpresa));
router.delete('/admin/empresas/:id', SecurityUtils.validateToken(AdminPlatformController.deleteEmpresa));

router.get(
  '/admin/madurez-direccion-proyectos',
  SecurityUtils.validateToken(MadurezDireccionController.listAllAdmin)
);

module.exports = router;