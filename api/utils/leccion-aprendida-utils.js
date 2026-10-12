/**
 * Utils de Lecciones Aprendidas (Punto 14).
 *
 * Se almacenan en la columna JSONB existente `proyecto.lecciones_aprendidas`
 * como un ARRAY de objetos. Esto evita migraciones de BD y mantiene la
 * agregación por programa (api/utils/programa-utils.js cuenta `lecciones.length`).
 *
 * Se normaliza el formato legado (objeto `{ descripcion, fechaCierre }` o texto
 * plano) para no perder información de proyectos ya existentes.
 */
const crypto = require('crypto');
const { Proyecto } = require('../models/index');

const CATEGORIAS = ['Técnica', 'Gestión', 'Equipo', 'Proceso', 'Otra'];
const TIPOS = ['positiva', 'negativa', 'mejora'];

function nuevoId() {
    if (crypto.randomUUID) return crypto.randomUUID();
    return `lcc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Convierte cualquier representación almacenada en un array de lecciones normalizadas.
 * @param {*} valor JSONB (array | objeto | string | null)
 * @returns {Array<object>}
 */
function normalizarLecciones(valor) {
    if (!valor) return [];

    let data = valor;
    if (typeof data === 'string') {
        const texto = data.trim();
        if (!texto) return [];
        try {
            data = JSON.parse(texto);
        } catch {
            // Texto plano legado => una sola lección descriptiva.
            return [normalizarLeccion({ descripcion: data })];
        }
    }

    if (Array.isArray(data)) {
        return data.map(normalizarLeccion);
    }

    // Objeto legado { descripcion, fechaCierre } o un objeto suelto.
    if (typeof data === 'object') {
        return [normalizarLeccion({
            descripcion: data.descripcion || data.texto || '',
            fecha: data.fecha || data.fechaCierre || null,
            creadoEn: data.creadoEn || null,
        })];
    }

    return [];
}

function limpiarTexto(v, max = 5000) {
    if (v == null) return '';
    return String(v).trim().slice(0, max);
}

function normalizarFecha(valor) {
    if (!valor) return null;
    const d = new Date(valor);
    if (Number.isNaN(d.getTime())) return null;
    return d.toISOString().slice(0, 10);
}

/**
 * Normaliza una lección individual, completando campos faltantes.
 */
function normalizarLeccion(l) {
    const src = l && typeof l === 'object' ? l : {};
    const categoria = CATEGORIAS.includes(src.categoria) ? src.categoria : 'Otra';
    const tipo = TIPOS.includes(src.tipo) ? src.tipo : 'mejora';
    return {
        id: src.id ? String(src.id) : nuevoId(),
        titulo: limpiarTexto(src.titulo, 200),
        descripcion: limpiarTexto(src.descripcion, 5000),
        categoria,
        tipo,
        fecha: normalizarFecha(src.fecha),
        autorId: src.autorId != null ? Number(src.autorId) || null : null,
        autorNombre: limpiarTexto(src.autorNombre, 200),
        creadoEn: src.creadoEn ? new Date(src.creadoEn).toISOString() : new Date().toISOString(),
        actualizadoEn: src.actualizadoEn ? new Date(src.actualizadoEn).toISOString() : null,
    };
}

async function getProyectoParaLecciones(proyectoId) {
    const id = parseInt(proyectoId, 10);
    if (Number.isNaN(id)) {
        const err = new Error('Proyecto no encontrado');
        err.statusCode = 404;
        throw err;
    }
    const proyecto = await Proyecto.findByPk(id, { attributes: ['id', 'lecciones_aprendidas'] });
    if (!proyecto) {
        const err = new Error('Proyecto no encontrado');
        err.statusCode = 404;
        throw err;
    }
    return proyecto;
}

/**
 * Lista las lecciones del proyecto.
 */
async function listarLecciones(proyectoId) {
    const proyecto = await getProyectoParaLecciones(proyectoId);
    return normalizarLecciones(proyecto.lecciones_aprendidas);
}

async function guardarLecciones(proyecto, lecciones) {
    await proyecto.update({ lecciones_aprendidas: lecciones });
    return lecciones;
}

/**
 * Crea una lección y devuelve { lecciones, leccion }.
 * @param {number} proyectoId
 * @param {object} data
 * @param {{ id?: number, nombre?: string }} [usuario]
 */
async function crearLeccion(proyectoId, data, usuario = {}) {
    const body = data || {};
    const descripcion = limpiarTexto(body.descripcion, 5000);
    const titulo = limpiarTexto(body.titulo, 200);
    if (!titulo && !descripcion) {
        const err = new Error('Debe indicar un título o una descripción para la lección.');
        err.statusCode = 400;
        throw err;
    }

    const proyecto = await getProyectoParaLecciones(proyectoId);
    const lecciones = normalizarLecciones(proyecto.lecciones_aprendidas);

    const leccion = normalizarLeccion({
        id: nuevoId(),
        titulo: titulo || descripcion.slice(0, 80),
        descripcion,
        categoria: body.categoria,
        tipo: body.tipo,
        fecha: body.fecha || new Date().toISOString().slice(0, 10),
        autorId: usuario.id != null ? usuario.id : null,
        autorNombre: usuario.nombre || '',
        creadoEn: new Date().toISOString(),
    });

    lecciones.push(leccion);
    await guardarLecciones(proyecto, lecciones);
    return { lecciones, leccion };
}

/**
 * Actualiza una lección existente. Devuelve { lecciones, leccion }.
 */
async function actualizarLeccion(proyectoId, leccionId, data) {
    const body = data || {};
    const proyecto = await getProyectoParaLecciones(proyectoId);
    const lecciones = normalizarLecciones(proyecto.lecciones_aprendidas);

    const idx = lecciones.findIndex((l) => String(l.id) === String(leccionId));
    if (idx === -1) {
        const err = new Error('Lección no encontrada.');
        err.statusCode = 404;
        throw err;
    }

    const actual = lecciones[idx];
    const actualizada = normalizarLeccion({
        ...actual,
        titulo: body.titulo !== undefined ? body.titulo : actual.titulo,
        descripcion: body.descripcion !== undefined ? body.descripcion : actual.descripcion,
        categoria: body.categoria !== undefined ? body.categoria : actual.categoria,
        tipo: body.tipo !== undefined ? body.tipo : actual.tipo,
        fecha: body.fecha !== undefined ? body.fecha : actual.fecha,
        actualizadoEn: new Date().toISOString(),
    });

    lecciones[idx] = actualizada;
    await guardarLecciones(proyecto, lecciones);
    return { lecciones, leccion: actualizada };
}

/**
 * Elimina una lección. Devuelve { lecciones }.
 */
async function eliminarLeccion(proyectoId, leccionId) {
    const proyecto = await getProyectoParaLecciones(proyectoId);
    const lecciones = normalizarLecciones(proyecto.lecciones_aprendidas);
    const filtradas = lecciones.filter((l) => String(l.id) !== String(leccionId));
    if (filtradas.length === lecciones.length) {
        const err = new Error('Lección no encontrada.');
        err.statusCode = 404;
        throw err;
    }
    await guardarLecciones(proyecto, filtradas);
    return { lecciones: filtradas };
}

module.exports = {
    CATEGORIAS,
    TIPOS,
    normalizarLecciones,
    listarLecciones,
    crearLeccion,
    actualizarLeccion,
    eliminarLeccion,
};
