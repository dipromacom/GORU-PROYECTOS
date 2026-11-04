const {
    SolicitudAprobacion,
    AprobacionFirmante,
    Proyecto,
    Usuario,
    Persona,
    TipoLicencia,
    Interesado
} = require('../models/index');
const MailUtils = require('./mail-utils');
const logger = require('../logger/logger');
const path = require('path');
const file = path.basename(__filename);
const { PLAN_PERSONAL_ID } = require('../constants/plan-licencia');

/**
 * Verifica si un usuario tiene licencia profesional activa (o corporativa).
 * Los usuarios gratuitos/personales (PLAN_PERSONAL_ID = 2 o null) no pueden aprobar.
 */
const usuarioTieneLicenciaProfesional = (usuario) => {
    if (!usuario) return false;
    const tipoLicenciaId = usuario.tipo_licencia || (usuario.TipoLicencia && usuario.TipoLicencia.id);
    // Licencias id >= 3 (3: Equipos/Profesional, 4: Corporativo) o es_super_admin
    if (usuario.es_super_admin) return true;
    if (tipoLicenciaId && tipoLicenciaId > PLAN_PERSONAL_ID) return true;
    return false;
};

/**
 * Obtener lista de interesados/usuarios de un proyecto que califican para ser aprobadores
 * (usuarios registrados con licencia profesional).
 */
const getAprobadoresCandidatos = async (proyectoId) => {
    // 1. Obtener interesados del proyecto con email
    const interesados = await Interesado.findAll({
        where: { proyecto_id: proyectoId },
        attributes: ['id', 'email', 'nombre_interesado', 'cargo', 'rol']
    });

    const emails = interesados
        .map(i => (i.email || '').trim().toLowerCase())
        .filter(Boolean);

    // 2. Buscar usuarios de GORU correspondientes a esos emails
    const usuarios = await Usuario.findAll({
        where: {
            username: emails,
            suspendido: false,
            eliminado: false,
        },
        attributes: ['id', 'username', 'tipo_licencia', 'es_super_admin'],
        include: [
            { model: Persona, as: 'Persona', attributes: ['nombre', 'apellido'] },
            { model: TipoLicencia, as: 'TipoLicencia', attributes: ['id', 'nombre'] }
        ]
    });

    const userMap = new Map();
    usuarios.forEach(u => {
        userMap.set(u.username.toLowerCase(), u);
    });

    // 3. Mapear candidatos
    const candidatos = [];
    interesados.forEach(i => {
        const email = (i.email || '').trim().toLowerCase();
        const usr = userMap.get(email);
        const tieneUsuario = !!usr;
        const tieneLicencia = usr ? usuarioTieneLicenciaProfesional(usr) : false;
        const nombrePersona = (usr && usr.Persona) ? `${usr.Persona.nombre} ${usr.Persona.apellido}` : email;

        candidatos.push({
            interesadoId: i.id,
            nombre: i.nombre_interesado || nombrePersona,
            email: i.email,
            cargo: i.cargo,
            rol: i.rol,
            usuarioId: (usr && usr.id) ? usr.id : null,
            tieneUsuario,
            tieneLicencia,
            aptoParaAprobar: tieneUsuario && tieneLicencia
        });
    });

    return candidatos;
};

/**
 * Crear una nueva solicitud de aprobación
 */
const crearSolicitudAprobacion = async ({
    proyectoId,
    solicitanteId,
    moduloTipo,
    referenciaId = null,
    titulo,
    descripcion = null,
    firmantesIds = [], // Array de usuario_id
    snapshotData = null
}) => {
    if (!firmantesIds || firmantesIds.length === 0) {
        const err = new Error('Debe seleccionar al menos un aprobador con licencia profesional.');
        err.statusCode = 400;
        throw err;
    }

    // Validar que todos los firmantes tengan usuario y licencia profesional
    const firmantesUsuarios = await Usuario.findAll({
        where: { id: firmantesIds, suspendido: false, eliminado: false },
        attributes: ['id', 'username', 'tipo_licencia', 'es_super_admin'],
        include: [{ model: Persona, as: 'Persona', attributes: ['nombre', 'apellido'] }]
    });

    if (firmantesUsuarios.length !== firmantesIds.length) {
        const err = new Error('Uno o más aprobadores seleccionados no son usuarios válidos.');
        err.statusCode = 400;
        throw err;
    }

    for (const firmante of firmantesUsuarios) {
        if (!usuarioTieneLicenciaProfesional(firmante)) {
            const nombre = firmante.Persona ? `${firmante.Persona.nombre} ${firmante.Persona.apellido}` : firmante.username;
            const err = new Error(`El aprobador ${nombre} (${firmante.username}) no cuenta con una licencia profesional requerida.`);
            err.statusCode = 400;
            throw err;
        }
    }

    // Crear la solicitud
    const solicitud = await SolicitudAprobacion.create({
        proyecto_id: proyectoId,
        solicitante_id: solicitanteId,
        modulo_tipo: moduloTipo,
        referencia_id: referenciaId ? String(referenciaId) : null,
        titulo,
        descripcion,
        estado: 'EN_PROCESO',
        snapshot_data: snapshotData
    });

    // Crear los firmantes pendientes
    const firmantesData = firmantesIds.map(uid => ({
        solicitud_id: solicitud.id,
        usuario_id: uid,
        estado_voto: 'PENDIENTE',
    }));
    await AprobacionFirmante.bulkCreate(firmantesData);

    // Obtener detalles del proyecto y solicitante para los correos
    const proyecto = await Proyecto.findByPk(proyectoId, { attributes: ['id', 'nombre'] });
    const solicitante = await Usuario.findByPk(solicitanteId, {
        attributes: ['id', 'username'],
        include: [{ model: Persona, as: 'Persona', attributes: ['nombre', 'apellido'] }]
    });
    const solicitanteNombre = (solicitante && solicitante.Persona) ? `${solicitante.Persona.nombre} ${solicitante.Persona.apellido}` : ((solicitante && solicitante.username) || 'Un usuario');
    const proyNombreCreacion = (proyecto && proyecto.nombre) || '';

    // Notificar por correo a cada aprobador
    for (const firmante of firmantesUsuarios) {
        const email = firmante.username;
        const nombreAprobador = firmante.Persona ? firmante.Persona.nombre : email;
        const asunto = `[GORU] Solicitud de Aprobación Requerida: ${titulo} - Proyecto: ${proyNombreCreacion}`;
        const mensaje = `Estimado/a ${nombreAprobador},\n\n` +
            `${solicitanteNombre} ha enviado una solicitud de aprobación para "${titulo}" en el módulo de ${moduloTipo} del proyecto "${proyNombreCreacion}".\n\n` +
            (descripcion ? `Descripción / Instrucciones: ${descripcion}\n\n` : '') +
            `Por favor, ingrese a la plataforma GORU en la pestaña de Aprobaciones del proyecto para revisar el contenido y emitir su Visto Bueno o Rechazo con sus comentarios.\n\n` +
            `Saludos cordiales,\nEquipo GORU`;

        try {
            await MailUtils.enviarMail(email, asunto, mensaje);
        } catch (e) {
            logger.warn({ message: `No se pudo enviar correo de solicitud a ${email}: ${e.message}` });
        }
    }

    return await getSolicitudById(solicitud.id);
};

/**
 * Emitir voto (Visto Bueno o Rechazo)
 */
const emitirVotoAprobacion = async ({
    solicitudId,
    usuarioId,
    voto, // 'APROBADO' o 'RECHAZADO'
    comentario = null
}) => {
    if (!['APROBADO', 'RECHAZADO'].includes(voto)) {
        const err = new Error('El voto debe ser APROBADO o RECHAZADO.');
        err.statusCode = 400;
        throw err;
    }

    if (voto === 'RECHAZADO' && (!comentario || !comentario.trim())) {
        const err = new Error('Debe ingresar un comentario u observación al rechazar la solicitud.');
        err.statusCode = 400;
        throw err;
    }

    const solicitud = await SolicitudAprobacion.findByPk(solicitudId, {
        include: [
            {
                model: AprobacionFirmante,
                as: 'Firmantes',
                include: [{
                    model: Usuario,
                    as: 'Usuario',
                    attributes: ['id', 'username', 'tipo_licencia', 'es_super_admin'],
                    include: [{ model: Persona, as: 'Persona', attributes: ['nombre', 'apellido'] }]
                }]
            },
            {
                model: Proyecto,
                as: 'Proyecto',
                attributes: ['id', 'nombre']
            },
            {
                model: Usuario,
                as: 'Solicitante',
                attributes: ['id', 'username'],
                include: [{ model: Persona, as: 'Persona', attributes: ['nombre', 'apellido'] }]
            }
        ]
    });

    if (!solicitud) {
        const err = new Error('Solicitud de aprobación no encontrada.');
        err.statusCode = 404;
        throw err;
    }

    if (solicitud.estado !== 'EN_PROCESO') {
        const err = new Error(`Esta solicitud ya se encuentra finalizada (${solicitud.estado}). No se pueden registrar más votos.`);
        err.statusCode = 400;
        throw err;
    }

    // Buscar firmante
    const firmante = solicitud.Firmantes.find(f => String(f.usuario_id) === String(usuarioId));
    if (!firmante) {
        const err = new Error('Usted no está considerado como firmante en esta solicitud.');
        err.statusCode = 403;
        throw err;
    }

    if (firmante.estado_voto && firmante.estado_voto !== 'PENDIENTE') {
        const err = new Error('Usted ya ha emitido su voto para esta solicitud.');
        err.statusCode = 400;
        throw err;
    }

    // Validar licencia del firmante
    if (!usuarioTieneLicenciaProfesional(firmante.Usuario)) {
        const err = new Error('Se requiere una licencia profesional activa para aprobar.');
        err.statusCode = 403;
        throw err;
    }

    // Actualizar el voto del firmante
    await AprobacionFirmante.update({
        estado_voto: voto,
        fecha_voto: new Date(),
        comentario: comentario ? comentario.trim() : null
    }, {
        where: { id: firmante.id }
    });

    // Re-evaluar estado global de la solicitud
    const firmantesActualizados = await AprobacionFirmante.findAll({
        where: { solicitud_id: solicitud.id },
        include: [{
            model: Usuario,
            as: 'Usuario',
            attributes: ['id', 'username'],
            include: [{ model: Persona, as: 'Persona', attributes: ['nombre', 'apellido'] }]
        }]
    });

    const totalFirmantes = firmantesActualizados.length;
    const aprobados = firmantesActualizados.filter(f => f.estado_voto === 'APROBADO').length;
    const rechazados = firmantesActualizados.filter(f => f.estado_voto === 'RECHAZADO').length;
    const pendientes = firmantesActualizados.filter(f => f.estado_voto === 'PENDIENTE').length;

    let nuevoEstado = 'EN_PROCESO';

    if (rechazados > 0) {
        if (rechazados === totalFirmantes) {
            nuevoEstado = 'RECHAZADO_TOTAL';
        } else {
            nuevoEstado = 'RECHAZADO_PARCIAL';
        }
    } else if (aprobados === totalFirmantes) {
        nuevoEstado = 'APROBADO_TOTAL';
    }

    if (nuevoEstado !== solicitud.estado) {
        await SolicitudAprobacion.update(
            { estado: nuevoEstado },
            { where: { id: solicitud.id } }
        );
    }

    // Notificaciones por correo
    const votanteUsuario = firmante.Usuario;
    const votantePersona = (votanteUsuario && votanteUsuario.Persona) ? votanteUsuario.Persona : null;
    const votanteNombre = votantePersona ? `${votantePersona.nombre} ${votantePersona.apellido}` : ((votanteUsuario && votanteUsuario.username) || 'Un aprobador');
    const proyNombre = (solicitud.Proyecto && solicitud.Proyecto.nombre) || '';

    // Si alguien rechazó -> Enviar correo inmediato a todos los involucrados (solicitante + firmantes)
    if (voto === 'RECHAZADO') {
        const emailsParaNotificar = new Set();
        if (solicitud.Solicitante && solicitud.Solicitante.username) emailsParaNotificar.add(solicitud.Solicitante.username);
        firmantesActualizados.forEach(f => {
            if (f.Usuario && f.Usuario.username) emailsParaNotificar.add(f.Usuario.username);
        });

        const asuntoRechazo = `[GORU] Solicitud de Aprobación Rechazada: ${solicitud.titulo} - Proyecto: ${proyNombre}`;
        const mensajeRechazo = `Estimado/a,\n\n` +
            `Le informamos que ${votanteNombre} ha RECHAZADO la solicitud de aprobación "${solicitud.titulo}" en el módulo de ${solicitud.modulo_tipo}.\n\n` +
            `Motivo / Comentarios del rechazo:\n"${comentario}"\n\n` +
            `El flujo de aprobación ha quedado detenido (${nuevoEstado}). Por favor, revise las observaciones en la plataforma para realizar los ajustes necesarios y emitir una nueva solicitud.\n\n` +
            `Saludos cordiales,\nEquipo GORU`;

        for (const email of emailsParaNotificar) {
            try {
                await MailUtils.enviarMail(email, asuntoRechazo, mensajeRechazo);
            } catch (e) {
                logger.warn({ message: `No se pudo enviar correo de rechazo a ${email}: ${e.message}` });
            }
        }
    } else if (nuevoEstado === 'APROBADO_TOTAL') {
        // Notificar aprobación exitosa total a todos
        const emailsParaNotificar = new Set();
        if (solicitud.Solicitante && solicitud.Solicitante.username) emailsParaNotificar.add(solicitud.Solicitante.username);
        firmantesActualizados.forEach(f => {
            if (f.Usuario && f.Usuario.username) emailsParaNotificar.add(f.Usuario.username);
        });

        const asuntoExito = `[GORU] Solicitud Aprobada Exitosamente: ${solicitud.titulo} - Proyecto: ${proyNombre}`;
        const mensajeExito = `Estimado/a,\n\n` +
            `Nos complace informarle que todos los aprobadores han dado su Visto Bueno para "${solicitud.titulo}".\n\n` +
            `El documento ha quedado APROBADO TOTALMENTE y permanecerá guardado en el historial de aprobaciones del proyecto.\n\n` +
            `Saludos cordiales,\nEquipo GORU`;

        for (const email of emailsParaNotificar) {
            try {
                await MailUtils.enviarMail(email, asuntoExito, mensajeExito);
            } catch (e) {
                logger.warn({ message: `No se pudo enviar correo de aprobación total a ${email}: ${e.message}` });
            }
        }
    }

    return await getSolicitudById(solicitud.id);
};

/**
 * Obtener detalle de una solicitud con firmantes
 */
const getSolicitudById = async (id) => {
    return await SolicitudAprobacion.findByPk(id, {
        include: [
            {
                model: Usuario,
                as: 'Solicitante',
                attributes: ['id', 'username'],
                include: [{ model: Persona, as: 'Persona', attributes: ['nombre', 'apellido'] }]
            },
            {
                model: AprobacionFirmante,
                as: 'Firmantes',
                include: [{
                    model: Usuario,
                    as: 'Usuario',
                    attributes: ['id', 'username', 'tipo_licencia', 'es_super_admin'],
                    include: [{ model: Persona, as: 'Persona', attributes: ['nombre', 'apellido'] }]
                }]
            },
            {
                model: Proyecto,
                as: 'Proyecto',
                attributes: ['id', 'nombre']
            }
        ]
    });
};

/**
 * Obtener todas las solicitudes de un proyecto
 */
const getSolicitudesByProyecto = async (proyectoId) => {
    return await SolicitudAprobacion.findAll({
        where: { proyecto_id: proyectoId },
        include: [
            {
                model: Usuario,
                as: 'Solicitante',
                attributes: ['id', 'username'],
                include: [{ model: Persona, as: 'Persona', attributes: ['nombre', 'apellido'] }]
            },
            {
                model: AprobacionFirmante,
                as: 'Firmantes',
                include: [{
                    model: Usuario,
                    as: 'Usuario',
                    attributes: ['id', 'username', 'tipo_licencia', 'es_super_admin'],
                    include: [{ model: Persona, as: 'Persona', attributes: ['nombre', 'apellido'] }]
                }]
            }
        ],
        order: [['created_at', 'DESC']]
    });
};

/**
 * Verificar el estado de bloqueo para un módulo específico de un proyecto
 */
const getEstadoBloqueoModulo = async (proyectoId, moduloTipo, referenciaId = null) => {
    const where = {
        proyecto_id: proyectoId,
        modulo_tipo: moduloTipo,
    };
    if (referenciaId) {
        where.referencia_id = String(referenciaId);
    }

    // Buscar la solicitud más reciente para este módulo
    const ultimaSolicitud = await SolicitudAprobacion.findOne({
        where,
        include: [
            {
                model: Usuario,
                as: 'Solicitante',
                attributes: ['id', 'username'],
                include: [{ model: Persona, as: 'Persona', attributes: ['nombre', 'apellido'] }]
            },
            {
                model: AprobacionFirmante,
                as: 'Firmantes',
                include: [{
                    model: Usuario,
                    as: 'Usuario',
                    attributes: ['id', 'username'],
                    include: [{ model: Persona, as: 'Persona', attributes: ['nombre', 'apellido'] }]
                }]
            }
        ],
        order: [['created_at', 'DESC']]
    });

    if (!ultimaSolicitud) {
        return {
            bloqueado: false,
            estado: 'SIN_SOLICITUD',
            solicitud: null
        };
    }

    const estaBloqueado = ultimaSolicitud.estado === 'EN_PROCESO' || ultimaSolicitud.estado === 'APROBADO_TOTAL';

    return {
        bloqueado: estaBloqueado,
        estado: ultimaSolicitud.estado,
        solicitud: ultimaSolicitud
    };
};

module.exports = {
    usuarioTieneLicenciaProfesional,
    getAprobadoresCandidatos,
    crearSolicitudAprobacion,
    emitirVotoAprobacion,
    getSolicitudById,
    getSolicitudesByProyecto,
    getEstadoBloqueoModulo,
};
