/**
 * Utils para la configuración global del asistente de IA (Punto 15).
 * Tabla singleton config_ia (id = 1).
 */
const { ConfigIa } = require('../models/index');

const DEFAULT_POPUP_NOMBRE = 'Asistente IA';
const DEFAULT_POPUP_URL = '';

/**
 * Garantiza que exista la fila id=1.
 * Si no existe (instalaciones previas), la crea con los valores por defecto.
 */
async function ensureRow() {
    let row = await ConfigIa.findByPk(1);
    if (!row) {
        row = await ConfigIa.create({
            id: 1,
            ia_habilitada: true,
            popup_nombre: DEFAULT_POPUP_NOMBRE,
            popup_url: DEFAULT_POPUP_URL,
            fecha_actualizacion: new Date(),
        });
    }
    return row;
}

/**
 * Convierte el registro Sequelize a objeto plano.
 */
function toPlain(row) {
    const p = row.get ? row.get({ plain: true }) : row;
    return {
        ia_habilitada: p.ia_habilitada !== false,
        popup_nombre: p.popup_nombre || '',
        popup_url: p.popup_url || '',
        fecha_actualizacion: p.fecha_actualizacion,
        usuario_actualizacion_id: p.usuario_actualizacion_id,
    };
}

/**
 * Obtiene la configuración completa (crea la fila si no existe).
 */
async function getConfigPlain() {
    const row = await ensureRow();
    return toPlain(row);
}

/**
 * Configuración expuesta a cualquier usuario autenticado (sin datos de auditoría).
 * Si la tabla aún no existe (SQL no ejecutado) devuelve los valores por defecto
 * para no romper la carga del proyecto.
 */
async function getConfigPublica() {
    try {
        const c = await getConfigPlain();
        return {
            ia_habilitada: c.ia_habilitada,
            popup_nombre: c.popup_nombre,
            popup_url: c.popup_url,
        };
    } catch (e) {
        return {
            ia_habilitada: true,
            popup_nombre: DEFAULT_POPUP_NOMBRE,
            popup_url: DEFAULT_POPUP_URL,
        };
    }
}

/**
 * Normaliza y valida la URL del popup. Cadena vacía = sin popup configurado.
 * @param {*} url
 * @returns {string}
 */
function normalizeUrl(url) {
    if (url == null) return '';
    const s = String(url).trim();
    if (!s) return '';
    if (!/^https?:\/\//i.test(s)) {
        const err = new Error('La URL del asistente debe comenzar con http:// o https://.');
        err.statusCode = 400;
        throw err;
    }
    return s.slice(0, 2000);
}

/**
 * Interpreta un booleano tolerando strings ('true'/'false').
 * @param {*} v
 * @param {boolean} fallback
 */
function parseBool(v, fallback) {
    if (v === undefined || v === null || v === '') return fallback;
    if (typeof v === 'boolean') return v;
    if (typeof v === 'string') return v.toLowerCase() === 'true' || v === '1';
    return Boolean(v);
}

/**
 * Actualiza la configuración de IA.
 * @param {{ ia_habilitada?: boolean, popup_nombre?: string, popup_url?: string }} body
 * @param {number|null} [usuarioActualizacionId]
 */
async function updateConfig(body, usuarioActualizacionId) {
    const row = await ensureRow();
    const bodyObj = body || {};
    await row.update({
        ia_habilitada: parseBool(bodyObj.ia_habilitada, row.ia_habilitada),
        popup_nombre: bodyObj.popup_nombre !== undefined
            ? String(bodyObj.popup_nombre || '').trim().slice(0, 120)
            : row.popup_nombre,
        popup_url: bodyObj.popup_url !== undefined
            ? normalizeUrl(bodyObj.popup_url)
            : row.popup_url,
        fecha_actualizacion: new Date(),
        usuario_actualizacion_id: usuarioActualizacionId || null,
    });
    return getConfigPlain();
}

module.exports = {
    ensureRow,
    getConfigPlain,
    getConfigPublica,
    updateConfig,
    DEFAULT_POPUP_NOMBRE,
    DEFAULT_POPUP_URL,
};
