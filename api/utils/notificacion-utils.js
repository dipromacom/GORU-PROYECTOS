const { Op } = require('sequelize');
const models = require('../models/index');
const {
    Proyecto,
    Usuario,
    Tarea,
    KanbanStatus,
    KanbanTask,
    GanttTask,
    NotificacionConfig,
    Notificacion,
} = models;
const { listDestinatariosCorreoProyecto } = require('./interesados-correo-utils');
const { enviarMail } = require('./mail-utils');
const logger = require('../logger/logger');
const path = require('path');

const file = path.basename(__filename);
const FRECUENCIAS_PERMITIDAS = [6, 12, 24, 48];
const FUENTES = {
    todo: 'To Do',
    kanban: 'Kanban',
    gantt: 'Gantt',
    alcance: 'Entregables',
    hitos: 'Hitos',
    plan_respuesta: 'Plan de respuesta',
    beneficio: 'Beneficio',
};

const ZONA_HORARIA = process.env.NOTIFICACIONES_TZ || 'America/Guayaquil';
const formatearFechaZona = (fecha) => {
    const partes = new Intl.DateTimeFormat('en-CA', {
        timeZone: ZONA_HORARIA,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(fecha);
    const valores = {};
    partes.forEach((parte) => {
        valores[parte.type] = parte.value;
    });
    return valores.year + '-' + valores.month + '-' + valores.day;
};
const horaEnZona = (fecha) => {
    const partes = new Intl.DateTimeFormat('en-US', {
        timeZone: ZONA_HORARIA,
        hour: '2-digit',
        hourCycle: 'h23',
    }).formatToParts(fecha);
    const parteHora = partes.find((parte) => parte.type === 'hour');
    return parteHora ? parseInt(parteHora.value, 10) : NaN;
};
const fechaHoy = () => formatearFechaZona(new Date());
const textoFecha = (valor) => {
    if (!valor) return null;
    if (typeof valor === 'string') return valor.slice(0, 10);
    const fecha = new Date(valor);
    if (isNaN(fecha.getTime())) return null;
    return fecha.toISOString().slice(0, 10);
};
const esPasada = (valor, hoy) => {
    const fecha = textoFecha(valor);
    return !!fecha && fecha < hoy;
};
const esArreglo = (valor) => Array.isArray(valor);
const primerValor = (objeto, claves) => {
    if (!objeto || typeof objeto !== 'object') return null;
    for (let i = 0; i < claves.length; i++) {
        if (objeto[claves[i]] !== undefined && objeto[claves[i]] !== null && objeto[claves[i]] !== '') {
            return objeto[claves[i]];
        }
    }
    return null;
};

const normalizarDestinatarios = (raw) => {
    const lista = esArreglo(raw) ? raw : [];
    const porEmail = {};
    lista.forEach((item) => {
        if (!item) return;
        const email = typeof item === 'string' ? item : (item.email || '');
        const normalizado = String(email).trim().toLowerCase();
        if (!normalizado) return;
        porEmail[normalizado] = {
            id: item.id === undefined || item.id === null || item.id === '' ? null : Number(item.id),
            nombre: item.nombre || normalizado,
            email: String(email).trim(),
            origen: item.origen || 'manual',
        };
    });
    return Object.keys(porEmail).map((clave) => porEmail[clave]);
};

const listarCandidatos = async (proyectoId) => {
    const pid = parseInt(proyectoId, 10);
    if (isNaN(pid)) return [];
    const correos = await listDestinatariosCorreoProyecto(pid);
    const emails = correos.map((item) => item.email).filter(Boolean);
    const usuarios = emails.length
        ? await Usuario.findAll({
            where: { username: { [Op.in]: emails } },
            attributes: ['id', 'username'],
        })
        : [];
    const porEmail = {};
    usuarios.forEach((usuario) => {
        if (usuario.username) porEmail[String(usuario.username).toLowerCase()] = usuario.id;
    });
    return correos.map((item) => ({
        id: porEmail[String(item.email).toLowerCase()] || null,
        nombre: item.nombre || item.email,
        email: item.email,
        origen: item.origen || 'manual',
    }));
};

const obtenerConfig = async (proyectoId) => {
    const pid = parseInt(proyectoId, 10);
    if (isNaN(pid)) return null;
    const config = await NotificacionConfig.findOne({ where: { proyecto_id: pid } });
    if (!config) return null;
    return {
        id: config.id,
        proyecto_id: config.proyecto_id,
        activa: config.activa !== false,
        frecuencia_horas: FRECUENCIAS_PERMITIDAS.indexOf(config.frecuencia_horas) >= 0
            ? config.frecuencia_horas
            : 24,
        hora_envio: config.hora_envio || '08:00',
        destinatarios: normalizarDestinatarios(config.destinatarios),
        ultimo_envio: config.ultimo_envio || null,
    };
};

const guardarConfig = async (proyectoId, payload, usuarioId) => {
    const pid = parseInt(proyectoId, 10);
    if (isNaN(pid)) throw new Error('Proyecto inválido');
    const frecuencia = parseInt(payload && payload.frecuencia_horas, 10);
    const frecuencia_horas = FRECUENCIAS_PERMITIDAS.indexOf(frecuencia) >= 0 ? frecuencia : 24;
    const hora = payload && payload.hora_envio ? String(payload.hora_envio).slice(0, 5) : '08:00';
    const valores = {
        activa: payload && payload.activa !== undefined ? payload.activa !== false : true,
        frecuencia_horas: frecuencia_horas,
        hora_envio: /^\d{2}:\d{2}$/.test(hora) ? hora : '08:00',
        destinatarios: normalizarDestinatarios(payload && payload.destinatarios),
        creado_por: usuarioId || null,
    };
    const existente = await NotificacionConfig.findOne({ where: { proyecto_id: pid } });
    if (existente) {
        await existente.update(valores);
    } else {
        await NotificacionConfig.create(Object.assign({ proyecto_id: pid }, valores));
    }
    return obtenerConfig(pid);
};

const proyectosDelConfig = async (config) => {
    const proyecto = await Proyecto.findByPk(config.proyecto_id, {
        attributes: ['id', 'nombre', 'modo'],
    });
    if (!proyecto) return [];
    const proyectos = [{ id: proyecto.id, nombre: proyecto.nombre, esPrograma: proyecto.modo === 'PR' }];
    if (proyecto.modo === 'PR') {
        const hijos = await Proyecto.findAll({
            where: { programa_id: proyecto.id },
            attributes: ['id', 'nombre'],
        });
        hijos.forEach((hijo) => proyectos.push({
            id: hijo.id,
            nombre: hijo.nombre,
            esPrograma: false,
        }));
    }
    return proyectos;
};

const detectarRetrasos = async (proyectos, hoy) => {
    const hallazgos = [];
    const ids = proyectos.map((item) => item.id);
    const nombres = {};
    proyectos.forEach((item) => { nombres[item.id] = item.nombre; });

    if (!ids.length) return hallazgos;

    const tareas = await Tarea.findAll({
        where: {
            proyecto_id: { [Op.in]: ids },
            done: { [Op.ne]: true },
            duedate: { [Op.lt]: new Date(hoy + 'T00:00:00') },
        },
        attributes: ['id', 'label', 'duedate', 'proyecto_id'],
    });
    tareas.forEach((tarea) => {
        hallazgos.push({
            proyecto_id: tarea.proyecto_id,
            proyecto_nombre: nombres[tarea.proyecto_id] || '-',
            fuente: 'todo',
            entidad_id: String(tarea.id),
            titulo: 'Tarea To Do vencida',
            mensaje: 'La tarea "' + (tarea.label || 'sin título') + '" está vencida desde el '
                + textoFecha(tarea.duedate) + '.',
            fecha_evento: textoFecha(tarea.duedate),
        });
    });

    const estadosKanban = await KanbanStatus.findAll({
        where: { project_id: { [Op.in]: ids } },
        attributes: ['id', 'project_id'],
    });
    const estadoPorId = {};
    estadosKanban.forEach((estado) => { estadoPorId[String(estado.id)] = estado.project_id; });
    const statusIds = estadosKanban.map((estado) => estado.id);
    const kanbanTasks = statusIds.length
        ? await KanbanTask.findAll({
            where: {
                status_id: { [Op.in]: statusIds },
                closed_at: null,
                deadline: { [Op.lt]: new Date(hoy + 'T00:00:00') },
            },
            attributes: ['id', 'content', 'deadline', 'status_id'],
        })
        : [];
    kanbanTasks.forEach((tarea) => {
        const proyectoId = estadoPorId[String(tarea.status_id)];
        if (!proyectoId || ids.indexOf(proyectoId) < 0) return;
        hallazgos.push({
            proyecto_id: proyectoId,
            proyecto_nombre: nombres[proyectoId] || '-',
            fuente: 'kanban',
            entidad_id: String(tarea.id),
            titulo: 'Tarjeta Kanban vencida',
            mensaje: 'La tarjeta "' + String(tarea.content || 'sin título').slice(0, 120) + '" está vencida desde el '
                + textoFecha(tarea.deadline) + '.',
            fecha_evento: textoFecha(tarea.deadline),
        });
    });

    const ganttTasks = await GanttTask.findAll({
        where: {
            project_id: { [Op.in]: ids },
            progress: { [Op.lt]: 100 },
            end_date: { [Op.lt]: new Date(hoy + 'T00:00:00') },
        },
        attributes: ['id', 'name', 'end_date', 'project_id'],
    });
    ganttTasks.forEach((tarea) => {
        const nombre = tarea.name || 'actividad sin título';
        hallazgos.push({
            proyecto_id: tarea.project_id,
            proyecto_nombre: nombres[tarea.project_id] || '-',
            fuente: 'gantt',
            entidad_id: String(tarea.id),
            titulo: 'Actividad de Gantt vencida',
            mensaje: 'La actividad "' + nombre + '" debía finalizar el ' + textoFecha(tarea.end_date) + '.',
            fecha_evento: textoFecha(tarea.end_date),
        });
    });

    const proyectosJson = await Proyecto.findAll({
        where: { id: { [Op.in]: ids } },
        attributes: [
            'id',
            'alcance_entregables',
            'tiempo_fechas_criticas',
            'riesgos',
            'beneficios',
        ],
    });

    proyectosJson.forEach((proyecto) => {
        const listas = [
            { fuente: 'alcance', datos: proyecto.alcance_entregables, titulo: 'Entregable vencido' },
            { fuente: 'hitos', datos: proyecto.tiempo_fechas_criticas, titulo: 'Hito vencido' },
        ];
        listas.forEach((grupo) => {
            const datos = esArreglo(grupo.datos) ? grupo.datos : [];
            datos.forEach((item, index) => {
                const fecha = primerValor(item, ['deadline', 'fecha_entregable', 'fecha', 'fecha_hito', 'fechaFin']);
                const completo = item && (item.completado === true || item.cumplido === true);
                if (!completo && esPasada(fecha, hoy)) {
                    hallazgos.push({
                        proyecto_id: proyecto.id,
                        proyecto_nombre: nombres[proyecto.id] || '-',
                        fuente: grupo.fuente,
                        entidad_id: (item && (item.id || item.descripcion)) ? String(item.id || item.descripcion) : String(index),
                        titulo: grupo.titulo,
                        mensaje: 'El item "' + String(primerValor(item, ['descripcion', 'nombre', 'titulo']) || 'sin título').slice(0, 120)
                            + '" tiene fecha límite del ' + textoFecha(fecha) + ' y sigue pendiente.',
                        fecha_evento: textoFecha(fecha),
                    });
                }
            });
        });

        const riesgos = esArreglo(proyecto.riesgos) ? proyecto.riesgos : [];
        riesgos.forEach((riesgo, indexRiesgo) => {
            const planes = esArreglo(riesgo && riesgo.planes_respuesta) ? riesgo.planes_respuesta : [];
            planes.forEach((plan, indexPlan) => {
                const fecha = plan && plan.fecha_realizacion;
                if (plan && plan.completado !== true && esPasada(fecha, hoy)) {
                    hallazgos.push({
                        proyecto_id: proyecto.id,
                        proyecto_nombre: nombres[proyecto.id] || '-',
                        fuente: 'plan_respuesta',
                        entidad_id: 'riesgo-' + indexRiesgo + '-plan-' + (plan.id || indexPlan),
                        titulo: 'Plan de respuesta vencido',
                        mensaje: 'El plan de respuesta "' + String(plan.descripcion || 'sin descripción').slice(0, 120)
                            + '" debía realizarse el ' + textoFecha(fecha) + '.',
                        fecha_evento: textoFecha(fecha),
                    });
                }
            });
        });

        const beneficios = esArreglo(proyecto.beneficios) ? proyecto.beneficios : [];
        beneficios.forEach((objetivo, indexObjetivo) => {
            const items = esArreglo(objetivo && objetivo.beneficios) ? objetivo.beneficios : [];
            items.forEach((beneficio, indexBen) => {
                const fecha = beneficio && beneficio.deadline;
                if (beneficio && beneficio.cumplido !== true && esPasada(fecha, hoy)) {
                    hallazgos.push({
                        proyecto_id: proyecto.id,
                        proyecto_nombre: nombres[proyecto.id] || '-',
                        fuente: 'beneficio',
                        entidad_id: 'ben-' + indexObjetivo + '-' + (beneficio.id || indexBen),
                        titulo: 'Beneficio vencido',
                        mensaje: 'El beneficio "' + String(beneficio.descripcion || 'sin descripción').slice(0, 120)
                            + '" tiene fecha límite del ' + textoFecha(fecha) + ' y sigue pendiente.',
                        fecha_evento: textoFecha(fecha),
                    });
                }
            });
        });
    });

    return hallazgos;
};

const configEsVencida = (config, ahora) => {
    const ultimo = config.ultimo_envio ? new Date(config.ultimo_envio) : null;
    if (ultimo && isNaN(ultimo.getTime())) return true;
    if (!ultimo) return true;
    const horas = FRECUENCIAS_PERMITIDAS.indexOf(config.frecuencia_horas) >= 0
        ? config.frecuencia_horas
        : 24;
    return (ahora.getTime() - ultimo.getTime()) >= horas * 60 * 60 * 1000;
};

const configEnHorario = (config, ahora) => {
    const hora = String(config.hora_envio || '08:00');
    const partes = hora.split(':');
    const horaConfig = parseInt(partes[0], 10);
    if (isNaN(horaConfig)) return false;
    const horaActual = horaEnZona(ahora);
    if (isNaN(horaActual)) return false;
    return horaActual >= horaConfig;
};

const construirMensajeCorreo = (proyectoNombre, hallazgos) => {
    const filas = hallazgos.map((item) => (
        '<li><strong>' + FUENTES[item.fuente] + ':</strong> ' + item.mensaje + '</li>'
    )).join('');
    return '<p>Estimado/a:</p><p>Se registraron elementos pendientes o vencidos en <strong>'
        + proyectoNombre + '</strong>:</p><ul>' + filas + '</ul>'
        + '<p>Por favor, revisalos en GORU.</p><p>Equipo GORU</p>';
};

const procesarNotificaciones = async () => {
    const ahora = new Date();
    const hoy = fechaHoy();
    const ciclo = ahora.toISOString().slice(0, 13).replace(/[-:T]/g, '');
    const configs = await NotificacionConfig.findAll({
        where: { activa: true },
    });
    let procesados = 0;

    for (let i = 0; i < configs.length; i++) {
        const config = configs[i];
        if (!configEsVencida(config, ahora) || !configEnHorario(config, ahora)) continue;
        const destinatarios = normalizarDestinatarios(config.destinatarios);
        if (!destinatarios.length) continue;

        const proyectos = await proyectosDelConfig(config);
        if (!proyectos.length) continue;
        const hallazgos = await detectarRetrasos(proyectos, hoy);
        if (!hallazgos.length) {
            await config.update({ ultimo_envio: ahora });
            continue;
        }

        const usuarios = {};
        destinatarios.forEach((destinatario) => {
            if (destinatario.id) usuarios[destinatario.id] = destinatario;
        });
        const idsUsuarios = Object.keys(usuarios).map((id) => parseInt(id, 10)).filter((id) => !isNaN(id));

        if (idsUsuarios.length) {
            const existentes = await Notificacion.findAll({
                where: { ciclo: ciclo, usuario_id: { [Op.in]: idsUsuarios } },
                attributes: ['usuario_id', 'fuente', 'entidad_id'],
            });
            const yaCreadas = {};
            existentes.forEach((item) => {
                yaCreadas[item.usuario_id + '|' + item.fuente + '|' + item.entidad_id] = true;
            });

            for (let j = 0; j < hallazgos.length; j++) {
                const hallazgo = hallazgos[j];
                for (let k = 0; k < idsUsuarios.length; k++) {
                    const usuarioId = idsUsuarios[k];
                    const clave = usuarioId + '|' + hallazgo.fuente + '|' + hallazgo.entidad_id;
                    if (yaCreadas[clave]) continue;
                    await Notificacion.create({
                        proyecto_id: hallazgo.proyecto_id,
                        usuario_id: usuarioId,
                        titulo: hallazgo.titulo,
                        mensaje: hallazgo.mensaje,
                        fuente: hallazgo.fuente,
                        entidad_id: hallazgo.entidad_id,
                        fecha_evento: hallazgo.fecha_evento,
                        ciclo: ciclo,
                        leida: false,
                        email_enviado: false,
                    });
                    yaCreadas[clave] = true;
                    procesados++;
                }
            }
        }

        const proyectoPrincipal = proyectos[0];
        const mensaje = construirMensajeCorreo(proyectoPrincipal.nombre, hallazgos);
        for (let k = 0; k < destinatarios.length; k++) {
            const destinatario = destinatarios[k];
            if (!destinatario || !destinatario.email) continue;
            try {
                await enviarMail(destinatario.email, 'GORU — Elementos pendientes en ' + proyectoPrincipal.nombre, mensaje);
                if (destinatario.id) {
                    await Notificacion.update(
                        { email_enviado: true },
                        { where: { ciclo: ciclo, usuario_id: destinatario.id, proyecto_id: { [Op.in]: proyectos.map((p) => p.id) } } }
                    );
                }
            } catch (error) {
                logger.error({
                    message: error.message,
                    source: file,
                    method: 'procesarNotificaciones()',
                    params: { email: destinatario.email },
                });
            }
        }

        await config.update({ ultimo_envio: ahora });
    }

    return procesados;
};

const listarNotificaciones = async (usuarioId) => {
    const uid = parseInt(usuarioId, 10);
    if (isNaN(uid)) return { notificaciones: [], noLeidas: 0 };
    const filas = await Notificacion.findAll({
        where: { usuario_id: uid },
        order: [['creado_en', 'DESC']],
        limit: 100,
    });
    const proyectoIds = filas.map((fila) => fila.proyecto_id).filter((id, index, arr) => arr.indexOf(id) === index);
    const proyectos = proyectoIds.length
        ? await Proyecto.findAll({ where: { id: { [Op.in]: proyectoIds } }, attributes: ['id', 'nombre'] })
        : [];
    const nombrePorId = {};
    proyectos.forEach((proyecto) => { nombrePorId[proyecto.id] = proyecto.nombre; });
    const notificaciones = filas.map((fila) => ({
        id: fila.id,
        proyecto_id: fila.proyecto_id,
        proyecto_nombre: nombrePorId[fila.proyecto_id] || '-',
        titulo: fila.titulo,
        mensaje: fila.mensaje,
        fuente: fila.fuente,
        fecha_evento: fila.fecha_evento,
        leida: fila.leida !== false,
        creado_en: fila.creado_en,
    }));
    return {
        notificaciones: notificaciones,
        noLeidas: notificaciones.filter((item) => !item.leida).length,
    };
};

const contarNoLeidas = async (usuarioId) => {
    const uid = parseInt(usuarioId, 10);
    if (isNaN(uid)) return 0;
    return Notificacion.count({ where: { usuario_id: uid, leida: false } });
};

const marcarLeida = async (id, usuarioId) => {
    const uid = parseInt(usuarioId, 10);
    const nid = parseInt(id, 10);
    if (isNaN(uid) || isNaN(nid)) return false;
    const fila = await Notificacion.findOne({ where: { id: nid, usuario_id: uid } });
    if (!fila) return false;
    await fila.update({ leida: true });
    return true;
};

const marcarTodasLeidas = async (usuarioId) => {
    const uid = parseInt(usuarioId, 10);
    if (isNaN(uid)) return 0;
    const resultado = await Notificacion.update({ leida: true }, {
        where: { usuario_id: uid, leida: false },
    });
    return resultado[0] || 0;
};

module.exports = {
    FRECUENCIAS_PERMITIDAS,
    normalizarDestinatarios,
    listarCandidatos,
    obtenerConfig,
    guardarConfig,
    detectarRetrasos,
    procesarNotificaciones,
    listarNotificaciones,
    contarNoLeidas,
    marcarLeida,
    marcarTodasLeidas,
};
