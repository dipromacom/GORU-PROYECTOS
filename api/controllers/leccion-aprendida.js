/**
 * Controlador de Lecciones Aprendidas (Punto 14).
 * Endpoints montados bajo /api/proyecto/:id/lecciones
 *
 * Permisos:
 *   - GET            -> LECCIONES_VER
 *   - POST/PUT/DELETE-> LECCIONES_GEST
 */
const LeccionUtils = require('../utils/leccion-aprendida-utils');
const PermisoProyectoUtils = require('../utils/permiso-proyecto-utils');
const { Usuario } = require('../models/index');
const { decodeToken } = require('../utils/security-utils');

const { P } = PermisoProyectoUtils;

const httpErrorStatus = (error, fallback = 500) => (
    error.statusCode >= 400 && error.statusCode < 600 ? error.statusCode : fallback
);

const getUsuarioContexto = async (req) => {
    const { authorization } = req.headers;
    if (!authorization) return null;
    try {
        const { id } = decodeToken(authorization);
        if (id == null) return null;
        const u = await Usuario.findByPk(id, { attributes: ['id', 'username'] });
        return { id, nombre: u ? u.username : '' };
    } catch {
        return null;
    }
};

const getLecciones = async (req, res) => {
    try {
        const usuario = await getUsuarioContexto(req);
        if (!usuario) return res.status(401).json({ success: false, message: 'No autorizado' });
        const ok = await PermisoProyectoUtils.assertPermisoProyecto(res, usuario.id, req.params.id, P.LECCIONES_VER);
        if (!ok) return;

        const data = await LeccionUtils.listarLecciones(req.params.id);
        return res.status(200).json({ success: true, data });
    } catch (error) {
        return res.status(httpErrorStatus(error)).json({ success: false, message: error.message });
    }
};

const crearLeccion = async (req, res) => {
    try {
        const usuario = await getUsuarioContexto(req);
        if (!usuario) return res.status(401).json({ success: false, message: 'No autorizado' });
        const ok = await PermisoProyectoUtils.assertPermisoProyecto(res, usuario.id, req.params.id, P.LECCIONES_GEST);
        if (!ok) return;

        const { lecciones, leccion } = await LeccionUtils.crearLeccion(req.params.id, req.body, usuario);
        return res.status(201).json({ success: true, data: { lecciones, leccion } });
    } catch (error) {
        return res.status(httpErrorStatus(error)).json({ success: false, message: error.message });
    }
};

const actualizarLeccion = async (req, res) => {
    try {
        const usuario = await getUsuarioContexto(req);
        if (!usuario) return res.status(401).json({ success: false, message: 'No autorizado' });
        const ok = await PermisoProyectoUtils.assertPermisoProyecto(res, usuario.id, req.params.id, P.LECCIONES_GEST);
        if (!ok) return;

        const { lecciones, leccion } = await LeccionUtils.actualizarLeccion(
            req.params.id,
            req.params.leccionId,
            req.body
        );
        return res.status(200).json({ success: true, data: { lecciones, leccion } });
    } catch (error) {
        return res.status(httpErrorStatus(error)).json({ success: false, message: error.message });
    }
};

const eliminarLeccion = async (req, res) => {
    try {
        const usuario = await getUsuarioContexto(req);
        if (!usuario) return res.status(401).json({ success: false, message: 'No autorizado' });
        const ok = await PermisoProyectoUtils.assertPermisoProyecto(res, usuario.id, req.params.id, P.LECCIONES_GEST);
        if (!ok) return;

        const { lecciones } = await LeccionUtils.eliminarLeccion(req.params.id, req.params.leccionId);
        return res.status(200).json({ success: true, data: { lecciones } });
    } catch (error) {
        return res.status(httpErrorStatus(error)).json({ success: false, message: error.message });
    }
};

module.exports = {
    getLecciones,
    crearLeccion,
    actualizarLeccion,
    eliminarLeccion,
};
