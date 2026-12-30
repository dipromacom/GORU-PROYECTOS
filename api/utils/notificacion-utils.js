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
const ORDEN_FUENTES = ['todo', 'kanban', 'gantt', 'alcance', 'hitos', 'plan_respuesta', 'beneficio'];
const ACENTOS_FUENTES = {
    todo: '#d97706',
    kanban: '#2563eb',
    gantt: '#7c3aed',
    alcance: '#059669',
    hitos: '#dc2626',
    plan_respuesta: '#ea580c',
    beneficio: '#0d9488',
};
const WEB_URL = (process.env.GORU_WEB_URL || 'https://goru.grupogonzalez.ec').replace(/\/+$/, '');

const escaparHtml = (valor) => {
    const texto = valor === undefined || valor === null ? '' : String(valor);
    return texto
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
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
const fechaVisible = (valor) => {
    const fecha = textoFecha(valor);
    if (!fecha) return '';
    const partes = fecha.split('-');
    if (partes.length !== 3) return fecha;
    return partes[2] + '/' + partes[1] + '/' + partes[0];
};
const urlProyecto = (proyectoId) => WEB_URL + '/projects/' + encodeURIComponent(String(proyectoId));
const textoMensajeVisible = (mensaje) => String(mensaje === undefined || mensaje === null ? '' : mensaje)
    .replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, (coincidencia, anio, mes, dia) => dia + '/' + mes + '/' + anio);
const agruparHallazgos = (hallazgos) => {
    const grupos = [];
    ORDEN_FUENTES.forEach((fuente) => {
        const items = hallazgos.filter((item) => item.fuente === fuente);
        if (items.length) grupos.push({ fuente: fuente, titulo: FUENTES[fuente] || fuente, items: items });
    });
    return grupos;
};
const colorFuente = (fuente) => ACENTOS_FUENTES[fuente] || '#0f4c81';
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

const construirMensajeCorreo = (proyectoPrincipal, hallazgos, fechaEnvio) => {
    const grupos = agruparHallazgos(hallazgos);
    const fecha = fechaVisible(fechaEnvio);
    const nombreProyecto = proyectoPrincipal.nombre || 'el proyecto';
    const texto = ['GORU — Elementos pendientes', '', 'Estimado/a:', ''];
    texto.push('Se registraron ' + hallazgos.length + ' elementos pendientes o vencidos en '
        + nombreProyecto + ' al ' + fecha + '.');
    grupos.forEach((grupo) => {
        texto.push('');
        texto.push(grupo.titulo.toUpperCase() + ' (' + grupo.items.length + ')');
        grupo.items.forEach((item) => {
            texto.push('- ' + item.titulo);
            texto.push('  Proyecto: ' + (item.proyecto_nombre || nombreProyecto)
                + (item.fecha_evento ? ' · Vence: ' + fechaVisible(item.fecha_evento) : ''));
            texto.push('  ' + textoMensajeVisible(item.mensaje));
        });
    });
    texto.push('');
    texto.push('Revisar en GORU: ' + urlProyecto(proyectoPrincipal.id));
    texto.push('');
    texto.push('Equipo GORU');

    const html = [];
    html.push('<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>GORU</title></head>');
    html.push('<body style="margin:0;padding:0;background-color:#eef2f7;">');
    html.push('<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#eef2f7;padding:28px 12px;"><tr><td align="center">');
    html.push('<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:640px;background-color:#ffffff;border:1px solid #dfe6ef;border-radius:12px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;">');
    html.push('<tr><td style="background-color:#0f4c81;padding:26px 30px;">');
    html.push('<div style="font-size:22px;font-weight:bold;letter-spacing:2px;color:#ffffff;">GORU</div>');
    html.push('<div style="font-size:15px;color:#d8e6f3;padding-top:6px;">Resumen de elementos pendientes</div>');
    html.push('</td></tr>');
    html.push('<tr><td style="padding:26px 30px 6px 30px;">');
    html.push('<p style="margin:0 0 10px 0;font-size:15px;color:#1f2937;">Estimado/a:</p>');
    html.push('<p style="margin:0;font-size:15px;line-height:23px;color:#1f2937;">Se registraron <strong>'
        + hallazgos.length + '</strong> elementos pendientes o vencidos en <strong>'
        + escaparHtml(nombreProyecto) + '</strong> al <strong>' + escaparHtml(fecha) + '</strong>.</p>');
    html.push('</td></tr>');
    html.push('<tr><td style="padding:0 30px 8px 30px;">');
    grupos.forEach((grupo) => {
        const color = colorFuente(grupo.fuente);
        html.push('<div style="padding:22px 0 10px 0;border-bottom:2px solid ' + color + ';">');
        html.push('<span style="font-size:13px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;color:' + color + ';">'
            + escaparHtml(grupo.titulo) + '</span>');
        html.push('<span style="font-size:12px;color:#6b7280;padding-left:8px;">' + grupo.items.length
            + (grupo.items.length === 1 ? ' elemento' : ' elementos') + '</span>');
        html.push('</div>');
        grupo.items.forEach((item) => {
            html.push('<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:12px 0 0 0;border:1px solid #e5e9f0;border-left:4px solid '
                + color + ';border-radius:8px;background-color:#fbfcfe;">');
            html.push('<tr><td style="padding:14px 16px;">');
            html.push('<div style="font-size:12px;color:#6b7280;">'
                + escaparHtml(item.proyecto_nombre || nombreProyecto));
            if (item.fecha_evento) {
                html.push(' &nbsp;·&nbsp; Vence: <strong style="color:#374151;">' + escaparHtml(fechaVisible(item.fecha_evento)) + '</strong>');
            }
            html.push('</div>');
            html.push('<div style="font-size:15px;font-weight:bold;color:#111827;padding:5px 0 4px 0;">'
                + escaparHtml(item.titulo) + '</div>');
            html.push('<div style="font-size:14px;line-height:21px;color:#374151;">'
                + escaparHtml(textoMensajeVisible(item.mensaje)) + '</div>');
            html.push('<div style="padding-top:10px;"><a href="' + escaparHtml(urlProyecto(item.proyecto_id))
                + '" style="font-size:12px;font-weight:bold;color:' + color + ';text-decoration:none;">Ver en GORU &rarr;</a></div>');
            html.push('</td></tr></table>');
        });
    });
    html.push('</td></tr>');
    html.push('<tr><td style="padding:26px 30px 30px 30px;">');
    html.push('<a href="' + escaparHtml(urlProyecto(proyectoPrincipal.id))
        + '" style="display:inline-block;background-color:#0f4c81;color:#ffffff;text-decoration:none;font-size:14px;font-weight:bold;padding:13px 24px;border-radius:6px;">Revisar en GORU</a>');
    html.push('</td></tr>');
    html.push('<tr><td style="background-color:#f7f9fc;border-top:1px solid #e5e9f0;padding:18px 30px;font-size:12px;color:#6b7280;line-height:18px;">');
    html.push('Este resumen se genera automáticamente. Puede ajustar los destinatarios y la frecuencia en la configuración de notificaciones del proyecto.');
    html.push('</td></tr></table></td></tr></table></body></html>');

    return { texto: texto.join('\n'), html: html.join('') };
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
        const correo = construirMensajeCorreo(proyectoPrincipal, hallazgos, hoy);
        const asunto = 'GORU — ' + hallazgos.length
            + (hallazgos.length === 1 ? ' elemento pendiente en ' : ' elementos pendientes en ')
            + proyectoPrincipal.nombre;
        for (let k = 0; k < destinatarios.length; k++) {
            const destinatario = destinatarios[k];
            if (!destinatario || !destinatario.email) continue;
            try {
                await enviarMail(destinatario.email, asunto, correo.texto, null, { html: correo.html });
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
    construirMensajeCorreo,
    procesarNotificaciones,
    listarNotificaciones,
    contarNoLeidas,
    marcarLeida,
    marcarTodasLeidas,
};
