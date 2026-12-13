import React from 'react';
import { Page, Text, View, Document, StyleSheet, Image } from '@react-pdf/renderer';
import {
    beneficiosPlanos,
    kpisPlanosHastaFecha,
    nombresResponsables,
} from '../../libs/kpiOkr';

const styles = StyleSheet.create({
    page: {
        padding: 30,
        fontSize: 10,
        fontFamily: 'Helvetica',
    },
    title: {
        fontSize: 18,
        marginBottom: 20,
        textAlign: 'center',
        fontWeight: 'bold',
        color: '#0066cc',
    },
    section: {
        marginBottom: 15,
    },
    sectionTitle: {
        fontSize: 12,
        marginBottom: 8,
        fontWeight: 'bold',
        color: '#0066cc',
        borderBottomWidth: 1,
        borderBottomColor: '#0066cc',
        paddingBottom: 3,
    },
    sectionTitleDanger: {
        fontSize: 12,
        marginBottom: 8,
        fontWeight: 'bold',
        color: '#dc3545',
        borderBottomWidth: 1,
        borderBottomColor: '#dc3545',
        paddingBottom: 3,
    },
    row: {
        flexDirection: 'row',
        marginBottom: 4,
    },
    label: {
        fontWeight: 'bold',
        width: '35%',
        fontSize: 9,
    },
    value: {
        width: '65%',
        fontSize: 9,
    },
    textBlock: {
        marginTop: 5,
        padding: 8,
        backgroundColor: '#f5f5f5',
        borderRadius: 3,
        fontSize: 9,
        lineHeight: 1.4,
    },
    gridContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginTop: 8,
    },
    gridItem: {
        width: '33%',
        padding: 4,
        marginBottom: 8,
    },
    gridItemFull: {
        width: '50%',
        padding: 4,
        marginBottom: 8,
    },
    card: {
        padding: 8,
        backgroundColor: '#f8f9fa',
        borderRadius: 3,
        textAlign: 'center',
        minHeight: 50,
    },
    cardTitle: {
        fontSize: 8,
        marginBottom: 4,
        fontWeight: 'bold',
    },
    cardValue: {
        fontSize: 14,
        fontWeight: 'bold',
    },
    cardValueSuccess: { color: '#28a745' },
    cardValueDanger: { color: '#dc3545' },
    cardValueWarning: { color: '#ffc107' },

    // ── Tabla genérica ──
    table: {
        marginTop: 6,
        marginBottom: 6,
    },
    tableHeader: {
        flexDirection: 'row',
        backgroundColor: '#dee2e6',
        borderTopWidth: 1,
        borderLeftWidth: 1,
        borderTopColor: '#adb5bd',
        borderLeftColor: '#adb5bd',
    },
    tableHeaderDanger: {
        flexDirection: 'row',
        backgroundColor: '#f8d7da',
        borderTopWidth: 1,
        borderLeftWidth: 1,
        borderTopColor: '#f5c2c7',
        borderLeftColor: '#f5c2c7',
    },
    tableRow: {
        flexDirection: 'row',
        borderTopWidth: 1,
        borderLeftWidth: 1,
        borderTopColor: '#dee2e6',
        borderLeftColor: '#dee2e6',
    },
    tableRowAlt: {
        flexDirection: 'row',
        borderTopWidth: 1,
        borderLeftWidth: 1,
        borderTopColor: '#dee2e6',
        borderLeftColor: '#dee2e6',
        backgroundColor: '#f8f9fa',
    },
    tableCell: {
        padding: 4,
        fontSize: 8,
        borderRightWidth: 1,
        borderBottomWidth: 1,
        borderRightColor: '#dee2e6',
        borderBottomColor: '#dee2e6',
        flex: 1,
    },
    tableCellHeader: {
        padding: 4,
        fontSize: 8,
        fontWeight: 'bold',
        borderRightWidth: 1,
        borderBottomWidth: 1,
        borderRightColor: '#adb5bd',
        borderBottomColor: '#adb5bd',
        flex: 1,
    },
    tableCellCenter: {
        padding: 4,
        fontSize: 8,
        borderRightWidth: 1,
        borderBottomWidth: 1,
        borderRightColor: '#dee2e6',
        borderBottomColor: '#dee2e6',
        flex: 1,
        textAlign: 'center',
    },
    tableCellHeaderCenter: {
        padding: 4,
        fontSize: 8,
        fontWeight: 'bold',
        borderRightWidth: 1,
        borderBottomWidth: 1,
        borderRightColor: '#adb5bd',
        borderBottomColor: '#adb5bd',
        flex: 1,
        textAlign: 'center',
    },
    badgeSuccess: {
        backgroundColor: '#28a745',
        color: '#fff',
        padding: '2 5',
        borderRadius: 3,
        fontSize: 7,
    },
    badgeDanger: {
        backgroundColor: '#dc3545',
        color: '#fff',
        padding: '2 5',
        borderRadius: 3,
        fontSize: 7,
    },
    badgeWarning: {
        backgroundColor: '#ffc107',
        color: '#333',
        padding: '2 5',
        borderRadius: 3,
        fontSize: 7,
    },
    badgeSecondary: {
        backgroundColor: '#6c757d',
        color: '#fff',
        padding: '2 5',
        borderRadius: 3,
        fontSize: 7,
    },
    subSectionTitle: {
        fontSize: 10,
        fontWeight: 'bold',
        color: '#495057',
        marginBottom: 4,
        marginTop: 8,
    },
    warningBox: {
        backgroundColor: '#fff3cd',
        borderWidth: 1,
        borderColor: '#ffc107',
        borderRadius: 3,
        padding: 6,
        marginBottom: 4,
        fontSize: 8,
    },
    dangerText: {
        color: '#dc3545',
        fontWeight: 'bold',
    },
    // Estilos para la matriz de riesgos
    matrixContainer: { marginTop: 10, padding: 10, backgroundColor: '#f8f9fa', borderRadius: 5 },
    matrixGrid: { flexDirection: 'column', marginTop: 5 },
    matrixRow: { flexDirection: 'row', marginBottom: 2 },
    matrixCell: { width: '33.33%', padding: 8, margin: 1, borderRadius: 3, minHeight: 60 },
    matrixCellHigh: { backgroundColor: '#dc3545' },
    matrixCellMedium: { backgroundColor: '#ffc107' },
    matrixCellLow: { backgroundColor: '#28a745' },
    matrixCellText: { color: '#ffffff', fontSize: 8, textAlign: 'center', marginBottom: 2 },
    matrixCellLabel: { fontSize: 7, color: '#ffffff', fontWeight: 'bold', textAlign: 'center' },
    matrixCellRiesgos: { fontSize: 7, color: '#ffffff', marginTop: 3, textAlign: 'center' },
    matrixLabels: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 5, fontSize: 8 },
    legend: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 10, padding: 5 },
    legendItem: { flexDirection: 'row', alignItems: 'center' },
    legendColor: { width: 15, height: 15, marginRight: 5, borderRadius: 2 },
    legendText: { fontSize: 8 },
    footer: {
        position: 'absolute',
        bottom: 20, left: 30, right: 30,
        textAlign: 'center',
        fontSize: 8,
        color: '#666',
        borderTopWidth: 1,
        borderTopColor: '#ccc',
        paddingTop: 8,
    },
    pageNumber: {
        position: 'absolute',
        bottom: 20, right: 30,
        fontSize: 8,
        color: '#666',
    },
    logo: {
        width: 160,
        marginBottom: 20,
        alignSelf: 'center',
    },
});

// ── Helpers ──
const getBadgeStyle = (tipo) => {
    switch (tipo) {
        case 'success': return styles.badgeSuccess;
        case 'danger': return styles.badgeDanger;
        case 'warning': return styles.badgeWarning;
        default: return styles.badgeSecondary;
    }
};

const getBadgeEstadoCambio = (estado) => {
    switch (estado) {
        case 'Aprobado': return 'success';
        case 'No Aprobado': return 'danger';
        case 'En Revisión': return 'warning';
        default: return 'secondary';
    }
};

const getBadgeImpacto = (impacto) => {
    switch (impacto) {
        case 'Alto': return 'danger';
        case 'Mediano': return 'warning';
        default: return 'success';
    }
};

const calcularPromedioEncuesta = (enc) => {
    const campos = [
        'comunicacion', 'rapidez_respuesta', 'manejo_reuniones',
        'cumplimiento_plazos', 'cumplimiento_alcance', 'calidad_entregado',
        'nivel_capacitaciones', 'gestion_documentacion', 'experiencia_director',
        'satisfaccion_general'
    ];
    const suma = campos.reduce((acc, campo) => acc + (enc[campo] || 0), 0);
    return (suma / campos.length).toFixed(1);
};

const getAnalisisImpacto = (s) =>
    typeof s.analisis_impacto === 'string' ? {} : (s.analisis_impacto || {});

const parseAnalisisImpacto = (s) => {
    if (!s?.analisis_impacto) return {};
    if (typeof s.analisis_impacto === 'string') {
        try {
            return JSON.parse(s.analisis_impacto);
        } catch {
            return {};
        }
    }
    return s.analisis_impacto;
};

const clean = (val) => {
    if (val === null || val === undefined || val === false) return '';
    return String(val);
};

const EmptyView = () => <View />;

const normalizarLeccionesPdf = (valor) => {
    if (!valor) return [];
    let data = valor;
    if (typeof data === 'string') {
        const texto = data.trim();
        if (!texto) return [];
        try {
            data = JSON.parse(texto);
        } catch {
            return [{
                id: 'legacy',
                titulo: texto.slice(0, 80),
                descripcion: texto,
                categoria: 'Otra',
                tipo: 'mejora',
                fecha: null,
                creadoEn: null,
                autorNombre: '',
            }];
        }
    }
    const normalizarUna = (l) => {
        const src = l && typeof l === 'object' ? l : {};
        return {
            id: src.id ? String(src.id) : '',
            titulo: src.titulo || '',
            descripcion: src.descripcion || '',
            categoria: src.categoria || 'Otra',
            tipo: src.tipo || 'mejora',
            fecha: src.fecha || null,
            creadoEn: src.creadoEn || null,
            autorNombre: src.autorNombre || '',
        };
    };
    if (Array.isArray(data)) return data.map(normalizarUna);
    if (typeof data === 'object') {
        return [normalizarUna({
            descripcion: data.descripcion || data.texto || '',
            fecha: data.fecha || data.fechaCierre || null,
        })];
    }
    return [];
};

const parseFechaInforme = (valor) => {
    if (!valor) return new Date();
    if (typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor)) {
        return new Date(valor + 'T23:59:59');
    }
    const fecha = new Date(valor);
    return isNaN(fecha.getTime()) ? new Date() : fecha;
};

const filtrarLeccionesHastaFecha = (lecciones, fechaInforme) => {
    const referencia = parseFechaInforme(fechaInforme);
    const fin = new Date(
        referencia.getFullYear(),
        referencia.getMonth(),
        referencia.getDate(),
        23, 59, 59, 999
    );
    return (lecciones || []).filter((l) => {
        if (!l) return false;
        const fechaLeccion = l.fecha || l.creadoEn;
        if (!fechaLeccion) return true;
        const fecha = new Date(fechaLeccion);
        if (isNaN(fecha.getTime())) return true;
        return fecha <= fin;
    });
};

const getEstadoLabel = (estado) => {
    switch (estado) {
        case 'P': return 'Planificado';
        case 'S': return 'Iniciado';
        case 'X': return 'En Ejecución';
        case 'E': return 'Cerrado';
        default: return '';
    }
};

const getTipoProyectoLabel = (tipo) => {
    switch (Number(tipo)) {
        case 1: return 'Ágil';
        case 2: return 'Predictivo';
        case 3: return 'Híbrido';
        default: return '';
    }
};

const InformeAvancePdf = ({
    informe,
    projectDetail,
    resumenEjecucion,
    resumenDesempeno,
    estadisticas,
    logs,
    riesgosList,
    leccionesAprendidas,
    leccionesAprendidasTexto = '',
    listaSolicitudes = [],
    listaEncuestas = [],
    alcanceEntregables = [],
    tiempoFechasCriticas = [],
    costoEntregable = [],
    calidadMetricas = [],
    todo = [],
    totalesAprobados = { tiempo: 0, dolares: 0, cantidad: 0 },
    presupuesto = 0,
    ganttSummary = null,
}) => {
    const esActividad = projectDetail?.modo === "A";
    const esPrograma = projectDetail?.modo === "PR";
    const cerrado = projectDetail?.estado === "E";
    const ejecutado = projectDetail?.estado === "X";
    const tipoEntidad = esActividad ? "Proyecto Personal" : esPrograma ? "Programa" : "Proyecto";

    const formatCurrency = (val) =>
        new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val || 0);
    const formatDate = (d) => d
        ? new Date(d).toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' })
        : 'No definida';

    // ── Elementos retrasados ──
    // Estructura real confirmada de BD:
    // alcanceEntregables:  { nombre, deadline, completado, fecha_entregable }
    // tiempoFechasCriticas:{ description, date, completado, fecha_hito }
    // costoEntregable:     { entregable, costo, costoReal, deadline, completado, fecha_cerrado }
    // calidadMetricas:     { entregable, metrica, completado }  ← sin deadline
    // todo:                { task/name/descripcion, dueDate, done }
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    const alcanceRetrasado = (alcanceEntregables || []).filter(ent => {
        const d = ent.deadline ? new Date(ent.deadline) : null;
        return d && d < hoy && !ent.completado;
    });
    const hitosRetrasados = (tiempoFechasCriticas || []).filter(h => {
        const d = h.date ? new Date(h.date) : null;
        return d && d < hoy && !h.completado;
    });
    const costosRetrasados = (costoEntregable || []).filter(c => {
        const d = c.deadline ? new Date(c.deadline) : null;
        return d && d < hoy && !c.completado;
    });
    // Calidad no tiene deadline → pendientes = no completadas
    const calidadPendiente = (calidadMetricas || []).filter(c => !c.completado);
    const tareasAtrasadas = (todo || []).filter(t => {
        const d = t.dueDate ? new Date(t.dueDate) : null;
        return d && d < hoy && !t.done;
    });
    const hayRetrasos = alcanceRetrasado.length > 0 || hitosRetrasados.length > 0 ||
        costosRetrasados.length > 0 || tareasAtrasadas.length > 0;
    const hayCualquierAlerta = hayRetrasos || calidadPendiente.length > 0;

    // ── Impacto acumulado de cambios Aprobados ──
    const solicitudesAprobadas = (listaSolicitudes || []).filter(s => s.estado === 'Aprobado');
    const impactoDolares = solicitudesAprobadas.reduce((acc, s) => {
        const val = parseFloat(getAnalisisImpacto(s).dolares);
        return acc + (isNaN(val) ? 0 : val);
    }, 0);
    const totalImpactoTiempo = solicitudesAprobadas
        .reduce((acc, s) => {
            const ai = typeof s.analisis_impacto === 'string'
                ? (() => { try { return JSON.parse(s.analisis_impacto); } catch { return {}; } })()
                : (s.analisis_impacto || {});
            return acc + Number(ai.tiempo || 0);
        }, 0);

    // ── Matriz de riesgos ──
    const generateRiskMatrix = (showResidual = false) => {
        const matrixData = [];
        for (let impacto = 3; impacto >= 1; impacto--) {
            const row = [];
            for (let probabilidad = 1; probabilidad <= 3; probabilidad++) {
                const riesgosEnCelda = (riesgosList || []).filter(r => {
                    const prob = showResidual && r.probabilidad_residual !== null ? r.probabilidad_residual : r.probabilidad;
                    const imp = showResidual && r.impacto_residual !== null ? r.impacto_residual : r.impacto;
                    return prob === probabilidad && imp === impacto;
                });
                const valor = probabilidad * impacto;
                let nivel = 'low';
                if (valor === 9) nivel = 'high';
                else if (valor >= 4) nivel = 'medium';
                row.push({ valor, nivel, riesgos: riesgosEnCelda });
            }
            matrixData.push(row);
        }
        return matrixData;
    };

    const getCellStyle = (nivel) => {
        switch (nivel) {
            case 'high': return styles.matrixCellHigh;
            case 'medium': return styles.matrixCellMedium;
            default: return styles.matrixCellLow;
        }
    };
    const getNivelLabel = (nivel) => {
        switch (nivel) {
            case 'high': return 'Alto';
            case 'medium': return 'Medio';
            default: return 'Bajo';
        }
    };

    const matrixInicial = riesgosList && riesgosList.length > 0 ? generateRiskMatrix(false) : null;
    const hasResidual = riesgosList && riesgosList.some(r => r.completado);
    const matrixResidual = hasResidual ? generateRiskMatrix(true) : null;
    const mostrarRecomendacionesIa = Boolean(
        informe.recomendaciones_ia && String(informe.recomendaciones_ia).trim() !== ''
    );
    const mostrarPlanIa = Boolean(
        informe.plan_sugerido_ia && String(informe.plan_sugerido_ia).trim() !== ''
    );
    const mostrarAnalisisImpacto = listaSolicitudes.some((s) => {
        const ai = parseAnalisisImpacto(s);
        return ai.tiempo || ai.dolares;
    });

    const leccionesLista = filtrarLeccionesHastaFecha(
        normalizarLeccionesPdf(leccionesAprendidas),
        informe.fecha_informe
    );
    const leccionesTexto = (typeof leccionesAprendidasTexto === 'string' && leccionesAprendidasTexto.trim())
        ? leccionesAprendidasTexto.trim()
        : (typeof leccionesAprendidas === 'string' ? leccionesAprendidas.trim() : '');

    const beneficiosDelPrograma = (projectDetail && projectDetail.beneficios) || [];
    const beneficiosListaPdf = beneficiosPlanos(beneficiosDelPrograma);
    const kpiOkrListaPdf = kpisPlanosHastaFecha(beneficiosDelPrograma, informe.fecha_informe);

    const totalEntregables = (alcanceEntregables || []).length;
    const entregablesCompletados = (alcanceEntregables || []).filter((e) => e && e.completado).length;
    const pctEntregables = totalEntregables > 0 ? Math.round((entregablesCompletados / totalEntregables) * 100) : 0;

    const totalHitos = (tiempoFechasCriticas || []).length;
    const hitosCompletados = (tiempoFechasCriticas || []).filter((h) => h && h.completado).length;
    const pctHitos = totalHitos > 0 ? Math.round((hitosCompletados / totalHitos) * 100) : 0;

    const totalTareas = (todo || []).length;
    const tareasCompletadas = (todo || []).filter((t) => t && t.done).length;
    const pctTareas = totalTareas > 0 ? Math.round((tareasCompletadas / totalTareas) * 100) : 0;

    const totalCambios = (listaSolicitudes || []).length;
    const cambiosEnRevision = (listaSolicitudes || []).filter((s) => s && s.estado === 'En Revisión').length;

    const totalEncuestas = (listaEncuestas || []).length;
    const promedioEncuestas = estadisticas && estadisticas.satisfaccionGeneral != null
        ? estadisticas.satisfaccionGeneral
        : 'N/A';

    const totalRiesgos = (riesgosList || []).length;
    const riesgosAltos = (riesgosList || []).filter((r) => {
        if (!r) return false;
        const prob = Number(r.probabilidad);
        const imp = Number(r.impacto);
        return !isNaN(prob) && !isNaN(imp) && prob * imp >= 9;
    }).length;
    const riesgosConPlan = (riesgosList || []).filter((r) => r && r.completado).length;

    return (
        <Document>
            {/* ══════════════════════════════════════════════════
                PÁGINA 1 — Info general + Satisfacción/Cambios
            ══════════════════════════════════════════════════ */}
            <Page size="A4" style={styles.page}>
                <Image src="/img/goru-logo.jpg" style={styles.logo} />
                <Text style={styles.title}>Informe de Avance del {tipoEntidad}</Text>

                {/* Info del informe */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Información del Informe</Text>
                    <View style={styles.row}>
                        <Text style={styles.label}>Generado por:</Text>
                        <Text style={styles.value}>{informe.nombre_persona}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text style={styles.label}>Fecha del Informe:</Text>
                        <Text style={styles.value}>
                            {new Date(informe.fecha_informe).toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' })}
                        </Text>
                    </View>
                </View>

                {/* Info del proyecto */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Información del {tipoEntidad}</Text>
                    <View style={styles.row}><Text style={styles.label}>Nombre:</Text><Text style={styles.value}>{projectDetail?.nombre}</Text></View>
                    <View style={styles.row}>
                        <Text style={styles.label}>Estado:</Text>
                        <Text style={styles.value}>{getEstadoLabel(projectDetail?.estado)}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text style={styles.label}>Director:</Text>
                        <Text style={styles.value}>
                            {projectDetail?.DirectorProyecto?.Persona
                                ? `${projectDetail.DirectorProyecto.Persona.nombre} ${projectDetail.DirectorProyecto.Persona.apellido}`
                                : 'No asignado'}
                        </Text>
                    </View>
                    <View style={styles.row}>
                        <Text style={styles.label}>Patrocinador:</Text>
                        <Text style={styles.value}>
                            {projectDetail?.Patrocinador?.Persona
                                ? `${projectDetail.Patrocinador.Persona.nombre} ${projectDetail.Patrocinador.Persona.apellido}`
                                : 'No asignado'}
                        </Text>
                    </View>
                    <View style={styles.row}><Text style={styles.label}>Departamento:</Text><Text style={styles.value}>{projectDetail?.Departamento?.nombre || 'N/A'}</Text></View>
                    <View style={styles.row}><Text style={styles.label}>Información breve:</Text><Text style={styles.value}>{projectDetail?.informacion || 'N/A'}</Text></View>
                    {!esPrograma ? (
                        <View style={styles.row}>
                            <Text style={styles.label}>Tipo de proyecto:</Text>
                            <Text style={styles.value}>{getTipoProyectoLabel(projectDetail?.tipo_proyecto)}</Text>
                        </View>
                    ) : (
                        <EmptyView />
                    )}
                    {/* ── Datos financieros y temporales para análisis ── */}
                    <View style={styles.row}>
                        <Text style={styles.label}>Presupuesto Planificado:</Text>
                        <Text style={[styles.value, { color: '#0066cc', fontWeight: 'bold' }]}>{formatCurrency(presupuesto)}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text style={styles.label}>Fecha de Inicio:</Text>
                        <Text style={styles.value}>{formatDate(projectDetail?.fecha_inicio)}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text style={styles.label}>Fecha de Cierre:</Text>
                        <Text style={styles.value}>{formatDate(projectDetail?.fecha_cierre)}</Text>
                    </View>
                    {ganttSummary ? (
                        <View>
                            <View style={styles.row}>
                                <Text style={styles.label}>Inicio del Proyecto (Gantt):</Text>
                                <Text style={styles.value}>{clean(ganttSummary.start)}</Text>
                            </View>
                            <View style={styles.row}>
                                <Text style={styles.label}>Fin del Proyecto (Gantt):</Text>
                                <Text style={styles.value}>{clean(ganttSummary.end)}</Text>
                            </View>
                            <View style={styles.row}>
                                <Text style={styles.label}>Total Días del Proyecto:</Text>
                                <Text style={[styles.value, { fontWeight: 'bold' }]}>{clean(ganttSummary.totalDays)} días</Text>
                            </View>
                        </View>
                    ) : (
                        <EmptyView />
                    )}
                </View>

                {/* Indicadores del informe */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Indicadores del Informe</Text>
                    <View style={styles.gridContainer}>
                        <View style={styles.gridItem}>
                            <View style={styles.card}>
                                <Text style={styles.cardTitle}>Entregables completados</Text>
                                <Text style={[styles.cardValue, styles.cardValueSuccess]}>
                                    {entregablesCompletados}/{totalEntregables}
                                </Text>
                                <Text style={{ fontSize: 7, color: '#666', marginTop: 2 }}>
                                    {pctEntregables}% del alcance
                                </Text>
                            </View>
                        </View>
                        <View style={styles.gridItem}>
                            <View style={styles.card}>
                                <Text style={styles.cardTitle}>Hitos completados</Text>
                                <Text style={[styles.cardValue, styles.cardValueSuccess]}>
                                    {hitosCompletados}/{totalHitos}
                                </Text>
                                <Text style={{ fontSize: 7, color: '#666', marginTop: 2 }}>
                                    {pctHitos}% de los hitos
                                </Text>
                            </View>
                        </View>
                        <View style={styles.gridItem}>
                            <View style={styles.card}>
                                <Text style={styles.cardTitle}>Tareas completadas</Text>
                                <Text style={[styles.cardValue, styles.cardValueSuccess]}>
                                    {tareasCompletadas}/{totalTareas}
                                </Text>
                                <Text style={{ fontSize: 7, color: '#666', marginTop: 2 }}>
                                    {pctTareas}% del To Do
                                </Text>
                            </View>
                        </View>
                        <View style={styles.gridItem}>
                            <View style={styles.card}>
                                <Text style={styles.cardTitle}>Cambios aprobados</Text>
                                <Text style={[styles.cardValue, { color: '#0066cc' }]}>
                                    {solicitudesAprobadas.length}/{totalCambios}
                                </Text>
                                <Text style={{ fontSize: 7, color: '#666', marginTop: 2 }}>
                                    {cambiosEnRevision} en revisión
                                </Text>
                            </View>
                        </View>
                        <View style={styles.gridItem}>
                            <View style={styles.card}>
                                <Text style={styles.cardTitle}>Encuestas de satisfacción</Text>
                                <Text style={[styles.cardValue, styles.cardValueSuccess]}>
                                    {promedioEncuestas} / 5
                                </Text>
                                <Text style={{ fontSize: 7, color: '#666', marginTop: 2 }}>
                                    {totalEncuestas} encuesta(s)
                                </Text>
                            </View>
                        </View>
                        <View style={styles.gridItem}>
                            <View style={styles.card}>
                                <Text style={styles.cardTitle}>Riesgos registrados</Text>
                                <Text style={[styles.cardValue, styles.cardValueWarning]}>
                                    {totalRiesgos}
                                </Text>
                                <Text style={{ fontSize: 7, color: '#666', marginTop: 2 }}>
                                    {riesgosAltos} alto(s) · {riesgosConPlan} con plan
                                </Text>
                            </View>
                        </View>
                        <View style={styles.gridItem}>
                            <View style={styles.card}>
                                <Text style={styles.cardTitle}>Lecciones aprendidas</Text>
                                <Text style={[styles.cardValue, { color: '#0066cc' }]}>
                                    {leccionesLista.length}
                                </Text>
                                <Text style={{ fontSize: 7, color: '#666', marginTop: 2 }}>
                                    hasta la fecha del informe
                                </Text>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Resumen satisfacción, cambios y desvío aprobado */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Resumen de Satisfacción y Control de Cambios</Text>
                    <View style={styles.gridContainer}>
                        <View style={{ width: '33%', padding: 4, marginBottom: 8 }}>
                            <View style={styles.card}>
                                <Text style={styles.cardTitle}>Promedio Encuestas de Satisfacción</Text>
                                <Text style={[styles.cardValue, styles.cardValueSuccess]}>
                                    {estadisticas?.satisfaccionGeneral || 'N/A'} / 5
                                </Text>
                                <Text style={{ fontSize: 7, color: '#666', marginTop: 2 }}>
                                    Basado en {estadisticas?.totalEncuestas || 0} encuesta(s)
                                </Text>
                            </View>
                        </View>
                        <View style={{ width: '33%', padding: 4, marginBottom: 8 }}>
                            <View style={styles.card}>
                                <Text style={styles.cardTitle}>Total Cambios de Estado</Text>
                                <Text style={[styles.cardValue, styles.cardValueSuccess]}>{logs?.length || 0}</Text>
                            </View>
                        </View>
                        <View style={{ width: '33%', padding: 4, marginBottom: 8 }}>
                            <View style={styles.card}>
                                <Text style={styles.cardTitle}>Solicitudes Aprobadas</Text>
                                <Text style={[styles.cardValue, { color: '#0066cc' }]}>{totalesAprobados.cantidad}</Text>
                                <Text style={{ fontSize: 7, color: '#666', marginTop: 2 }}>
                                    de {listaSolicitudes.length} solicitudes
                                </Text>
                            </View>
                        </View>
                    </View>

                    {/* Bloque desvío acumulado aprobado 
                    {totalesAprobados.cantidad > 0 && (
                        <View style={{
                            marginTop: 8,
                            padding: 8,
                            backgroundColor: '#fff3cd',
                            borderWidth: 1,
                            borderColor: '#ffc107',
                            borderRadius: 3,
                            flexDirection: 'row',
                            alignItems: 'center'
                        }}>
                            <View style={{ flex: 1 }}>
                                <Text style={{ fontSize: 7, fontWeight: 'bold', color: '#856404', marginBottom: 4 }}>
                                    TOTAL DESVÍO ACUMULADO (APROBADO)
                                </Text>
                                <View style={{ flexDirection: 'row', gap: 16 }}>
                                    <Text style={{ fontSize: 10, fontWeight: 'bold' }}>
                                        {totalesAprobados.tiempo} días laborables
                                    </Text>
                                    <Text style={{ fontSize: 10, fontWeight: 'bold', color: '#28a745', marginLeft: 16 }}>
                                        {formatCurrency(totalesAprobados.dolares)} USD adicionales
                                    </Text>
                                </View>
                            </View>
                        </View>
                    )}*/}
                </View>

                {/* Resumen Ejecución (solo si aplica) */}
                {(ejecutado || cerrado) && resumenEjecucion && !esActividad ? (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Resumen de Ejecución</Text>
                        <View style={styles.gridContainer}>
                            <View style={styles.gridItem}><View style={styles.card}><Text style={styles.cardTitle}>Avance de Alcance</Text><Text style={[styles.cardValue, styles.cardValueSuccess]}>{clean(resumenEjecucion.alcance)}%</Text></View></View>
                            <View style={styles.gridItem}><View style={styles.card}><Text style={styles.cardTitle}>Avance de Hitos</Text><Text style={[styles.cardValue, styles.cardValueSuccess]}>{clean(resumenEjecucion.hitos)}%</Text></View></View>
                            <View style={styles.gridItem}>
                                <View style={styles.card}>
                                    <Text style={styles.cardTitle}>Desviación de Costos</Text>
                                    <Text style={[styles.cardValue, resumenEjecucion.costoDesviacion >= 0 ? styles.cardValueSuccess : styles.cardValueDanger]}>
                                        {clean(resumenEjecucion.costoDesviacion)}%
                                    </Text>
                                </View>
                            </View>
                            <View style={styles.gridItem}><View style={styles.card}><Text style={styles.cardTitle}>{esPrograma ? 'Avance de Beneficios' : 'Avance de Calidad'}</Text><Text style={[styles.cardValue, styles.cardValueSuccess]}>{clean(esPrograma ? resumenEjecucion.beneficios : resumenEjecucion.calidad)}%</Text></View></View>
                            <View style={styles.gridItem}><View style={styles.card}><Text style={styles.cardTitle}>Nivel de Riesgo</Text><Text style={[styles.cardValue, styles.cardValueWarning]}>{clean(resumenEjecucion.riesgoPromedio)}%</Text></View></View>
                            {resumenEjecucion.gantt > 0 ? (
                                <View style={styles.gridItem}><View style={styles.card}><Text style={styles.cardTitle}>Avance de Gantt</Text><Text style={[styles.cardValue, styles.cardValueSuccess]}>{clean(resumenEjecucion.gantt)}%</Text></View></View>
                            ) : (
                                <EmptyView />
                            )}
                        </View>
                    </View>
                ) : (
                    <EmptyView />
                )}

                <Text style={styles.pageNumber} render={({ pageNumber }) => `Página ${pageNumber}`} fixed />
            </Page>

            {/* ══════════════════════════════════════════════════
                PÁGINA 2 — Detalle de Encuestas de Satisfacción
            ══════════════════════════════════════════════════ */}
            {listaEncuestas && listaEncuestas.length > 0 && (
                <Page size="A4" style={styles.page}>
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Detalle de Encuestas de Satisfacción</Text>
                        <View style={styles.table}>
                            <View style={styles.tableHeader}>
                                <Text style={[styles.tableCellHeader, { flex: 2 }]}>Nombre</Text>
                                <Text style={styles.tableCellHeaderCenter}>Fecha</Text>
                                <Text style={styles.tableCellHeaderCenter}>Comunicación</Text>
                                <Text style={styles.tableCellHeaderCenter}>Plazos</Text>
                                <Text style={styles.tableCellHeaderCenter}>Alcance</Text>
                                <Text style={styles.tableCellHeaderCenter}>Calidad</Text>
                                <Text style={styles.tableCellHeaderCenter}>Promedio</Text>
                            </View>
                            {listaEncuestas.map((enc, i) => {
                                const promedio = parseFloat(calcularPromedioEncuesta(enc));
                                return (
                                    <View key={enc.id} style={i % 2 === 0 ? styles.tableRow : styles.tableRowAlt}>
                                        <Text style={[styles.tableCell, { flex: 2 }]}>{enc.nombre}</Text>
                                        <Text style={styles.tableCellCenter}>{new Date(enc.createdAt).toLocaleDateString('es-ES')}</Text>
                                        <Text style={styles.tableCellCenter}>{enc.comunicacion || '-'}</Text>
                                        <Text style={styles.tableCellCenter}>{enc.cumplimiento_plazos || '-'}</Text>
                                        <Text style={styles.tableCellCenter}>{enc.cumplimiento_alcance || '-'}</Text>
                                        <Text style={styles.tableCellCenter}>{enc.calidad_entregado || '-'}</Text>
                                        <Text style={[styles.tableCellCenter, { fontWeight: 'bold' }]}>{promedio} / 5</Text>
                                    </View>
                                );
                            })}
                        </View>
                    </View>
                    <Text style={styles.pageNumber} render={({ pageNumber }) => `Página ${pageNumber}`} fixed />
                </Page>
            )}

            {/* ══════════════════════════════════════════════════
                PÁGINA 3 — Detalle de Control de Cambios
            ══════════════════════════════════════════════════ */}
            {listaSolicitudes && listaSolicitudes.length > 0 && (
                <Page size="A4" style={styles.page}>
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Detalle de Solicitudes de Control de Cambios</Text>
                        <View style={styles.table}>
                            <View style={styles.tableHeader}>
                                <Text style={[styles.tableCellHeader, { flex: 0.4 }]}>#</Text>
                                <Text style={[styles.tableCellHeader, { flex: 2 }]}>Nombre del Cambio</Text>
                                <Text style={[styles.tableCellHeader, { flex: 1.5 }]}>Solicitante</Text>
                                <Text style={styles.tableCellHeaderCenter}>Impacto</Text>
                                <Text style={styles.tableCellHeaderCenter}>Estado</Text>
                                <Text style={[styles.tableCellHeader, { flex: 2 }]}>Resolución</Text>
                            </View>
                            {listaSolicitudes.map((sol, i) => (
                                <View key={sol.id} style={i % 2 === 0 ? styles.tableRow : styles.tableRowAlt}>
                                    <Text style={[styles.tableCell, { flex: 0.4 }]}>{sol.id}</Text>
                                    <Text style={[styles.tableCell, { flex: 2 }]}>{sol.nombre_cambio}</Text>
                                    <Text style={[styles.tableCell, { flex: 1.5 }]}>{sol.nombre_solicitante}</Text>
                                    <Text style={[styles.tableCellCenter, getBadgeStyle(getBadgeImpacto(sol.impacto_proyecto))]}>
                                        {sol.impacto_proyecto}
                                    </Text>
                                    <Text style={[styles.tableCellCenter, getBadgeStyle(getBadgeEstadoCambio(sol.estado))]}>
                                        {sol.estado}
                                    </Text>
                                    <Text style={[styles.tableCell, { flex: 2, fontSize: 7 }]}>
                                        {sol.resolucion || 'Sin resolución'}
                                    </Text>
                                </View>
                            ))}
                        </View>

                        {/* Análisis de impacto — solo cuando tiempo o dólares tienen valor */}
                        {mostrarAnalisisImpacto ? (
                            <View>
                                <Text style={[styles.subSectionTitle, { marginTop: 14 }]}>Análisis de Impacto por Solicitud</Text>
                                {listaSolicitudes
                                    .filter(s => {
                                        const ai = parseAnalisisImpacto(s);
                                        return ai.tiempo || ai.dolares;
                                    })
                                    .map(sol => {
                                        const ai = parseAnalisisImpacto(sol);
                                        const impactoLines = [
                                            ai.descripcion ? (
                                                <Text key="desc">Descripción: {clean(ai.descripcion)}</Text>
                                            ) : null,
                                            ai.tiempo ? (
                                                <Text key="time">Impacto en tiempo: {clean(ai.tiempo)}</Text>
                                            ) : null,
                                            ai.dolares ? (
                                                <Text key="cost">Impacto económico: ${clean(ai.dolares)}</Text>
                                            ) : null,
                                        ].filter(Boolean);
                                        return (
                                            <View key={sol.id} style={[styles.warningBox, { marginBottom: 6 }]}>
                                                <Text style={{ fontWeight: 'bold', marginBottom: 3 }}>#{clean(sol.id)} — {clean(sol.nombre_cambio)}</Text>
                                                {impactoLines}
                                            </View>
                                        );
                                    })}
                            </View>
                        ) : (
                            <EmptyView />
                        )}

                        {solicitudesAprobadas.length > 0 ? (
                            <View style={{ marginTop: 14 }}>
                                <Text style={[styles.subSectionTitle, { color: '#28a745' }]}>
                                    Impacto Acumulado de Cambios Aprobados ({solicitudesAprobadas.length})
                                </Text>
                                <View style={[styles.gridContainer, { marginTop: 6 }]}>
                                    <View style={styles.gridItemFull}>
                                        <View style={[styles.card, { borderWidth: 1, borderColor: '#28a745' }]}>
                                            <Text style={styles.cardTitle}>Impacto Económico Total</Text>
                                            <Text style={[styles.cardValue, styles.cardValueSuccess]}>
                                                ${impactoDolares.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                            </Text>
                                            <Text style={{ fontSize: 7, color: '#666', marginTop: 2 }}>
                                                suma de {solicitudesAprobadas.length} solicitud{solicitudesAprobadas.length !== 1 ? 'es' : ''} aprobada{solicitudesAprobadas.length !== 1 ? 's' : ''}
                                            </Text>
                                        </View>
                                    </View>
                                    <View style={styles.gridItemFull}>
                                        <View style={[styles.card, { borderWidth: 1, borderColor: '#28a745' }]}>
                                            <Text style={styles.cardTitle}>Impacto en Tiempo</Text>
                                            {totalImpactoTiempo > 0 ? (
                                                <View>
                                                    <Text style={[styles.cardValue, styles.cardValueSuccess]}>
                                                        {clean(totalImpactoTiempo)}
                                                    </Text>
                                                    <Text style={{ fontSize: 7, color: '#666', marginTop: 2 }}>
                                                        días laborables acumulados
                                                    </Text>
                                                </View>
                                            ) : (
                                                <Text style={{ fontSize: 8, color: '#999', marginTop: 4 }}>
                                                    Sin impacto en tiempo registrado
                                                </Text>
                                            )}
                                        </View>
                                    </View>
                                </View>
                            </View>
                        ) : (
                            <EmptyView />
                        )}
                    </View>
                    <Text style={styles.pageNumber} render={({ pageNumber }) => `Página ${pageNumber}`} fixed />
                </Page>
            )}

            {/* ══════════════════════════════════════════════════
                PÁGINA 4 — Elementos Retrasados / Pendientes
            ══════════════════════════════════════════════════ */}
            {hayCualquierAlerta && (
                <Page size="A4" style={styles.page}>
                    <Text style={styles.sectionTitleDanger}>Elementos Retrasados / Pendientes</Text>

                    {/* Alcance: { nombre, deadline, completado, fecha_entregable } */}
                    {alcanceRetrasado.length > 0 ? (
                        <View style={styles.section}>
                            <Text style={styles.subSectionTitle}>
                                Alcance retrasado ({alcanceRetrasado.length} entregable(s))
                            </Text>
                            <View style={styles.table}>
                                <View style={styles.tableHeaderDanger}>
                                    <Text style={[styles.tableCellHeader, { flex: 2 }]}>Entregable</Text>
                                    <Text style={styles.tableCellHeaderCenter}>Fecha Límite</Text>
                                    <Text style={styles.tableCellHeaderCenter}>Fecha Entregable Real</Text>
                                </View>
                                {alcanceRetrasado.map((ent, i) => (
                                    <View key={i} style={i % 2 === 0 ? styles.tableRow : styles.tableRowAlt}>
                                        <Text style={[styles.tableCell, { flex: 2 }]}>{ent.nombre}</Text>
                                        <Text style={[styles.tableCellCenter, styles.dangerText]}>
                                            {ent.deadline ? new Date(ent.deadline).toLocaleDateString('es-ES') : '-'}
                                        </Text>
                                        <Text style={styles.tableCellCenter}>
                                            {ent.fecha_entregable ? new Date(ent.fecha_entregable).toLocaleDateString('es-ES') : '-'}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        </View>
                    ) : (
                        <EmptyView />
                    )}

                    {hitosRetrasados.length > 0 ? (
                        <View style={styles.section}>
                            <Text style={styles.subSectionTitle}>
                                Hitos retrasados ({hitosRetrasados.length})
                            </Text>
                            <View style={styles.table}>
                                <View style={styles.tableHeaderDanger}>
                                    <Text style={[styles.tableCellHeader, { flex: 2 }]}>Hito</Text>
                                    <Text style={styles.tableCellHeaderCenter}>Fecha Planificada</Text>
                                    <Text style={styles.tableCellHeaderCenter}>Fecha Real del Hito</Text>
                                </View>
                                {hitosRetrasados.map((h, i) => (
                                    <View key={i} style={i % 2 === 0 ? styles.tableRow : styles.tableRowAlt}>
                                        <Text style={[styles.tableCell, { flex: 2 }]}>{h.description}</Text>
                                        <Text style={[styles.tableCellCenter, styles.dangerText]}>
                                            {h.date ? new Date(h.date).toLocaleDateString('es-ES') : '-'}
                                        </Text>
                                        <Text style={styles.tableCellCenter}>
                                            {h.fecha_hito ? new Date(h.fecha_hito).toLocaleDateString('es-ES') : '-'}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        </View>
                    ) : (
                        <EmptyView />
                    )}

                    {costosRetrasados.length > 0 ? (
                        <View style={styles.section}>
                            <Text style={styles.subSectionTitle}>
                                Costos retrasados ({costosRetrasados.length})
                            </Text>
                            <View style={styles.table}>
                                <View style={styles.tableHeaderDanger}>
                                    <Text style={[styles.tableCellHeader, { flex: 2 }]}>Entregable</Text>
                                    <Text style={styles.tableCellHeaderCenter}>Costo Plan. ($)</Text>
                                    <Text style={styles.tableCellHeaderCenter}>Costo Real ($)</Text>
                                    <Text style={styles.tableCellHeaderCenter}>Fecha Límite</Text>
                                </View>
                                {costosRetrasados.map((c, i) => (
                                    <View key={i} style={i % 2 === 0 ? styles.tableRow : styles.tableRowAlt}>
                                        <Text style={[styles.tableCell, { flex: 2 }]}>{c.entregable}</Text>
                                        <Text style={styles.tableCellCenter}>{c.costo ?? '-'}</Text>
                                        <Text style={styles.tableCellCenter}>{c.costoReal ?? '-'}</Text>
                                        <Text style={[styles.tableCellCenter, styles.dangerText]}>
                                            {c.deadline ? new Date(c.deadline).toLocaleDateString('es-ES') : '-'}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        </View>
                    ) : (
                        <EmptyView />
                    )}

                    {calidadPendiente.length > 0 ? (
                        <View style={styles.section}>
                            <Text style={styles.subSectionTitle}>
                                Calidad pendiente ({calidadPendiente.length}) — sin fecha de cierre registrada
                            </Text>
                            <View style={styles.table}>
                                <View style={[styles.tableHeader, { backgroundColor: '#fff3cd' }]}>
                                    <Text style={[styles.tableCellHeader, { flex: 2 }]}>Entregable</Text>
                                    <Text style={[styles.tableCellHeader, { flex: 3 }]}>Métrica</Text>
                                </View>
                                {calidadPendiente.map((c, i) => (
                                    <View key={i} style={i % 2 === 0 ? styles.tableRow : styles.tableRowAlt}>
                                        <Text style={[styles.tableCell, { flex: 2 }]}>{c.entregable}</Text>
                                        <Text style={[styles.tableCell, { flex: 3, color: c.metrica ? '#000' : '#999' }]}>
                                            {c.metrica || 'Sin métrica definida'}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        </View>
                    ) : (
                        <EmptyView />
                    )}

                    {tareasAtrasadas.length > 0 ? (
                        <View style={styles.section}>
                            <Text style={styles.subSectionTitle}>
                                Tareas retrasadas ({tareasAtrasadas.length})
                            </Text>
                            <View style={styles.table}>
                                <View style={styles.tableHeaderDanger}>
                                    <Text style={[styles.tableCellHeader, { flex: 3 }]}>Tarea</Text>
                                    <Text style={styles.tableCellHeaderCenter}>Fecha Límite</Text>
                                </View>
                                {tareasAtrasadas.map((t, i) => (
                                    <View key={i} style={i % 2 === 0 ? styles.tableRow : styles.tableRowAlt}>
                                        <Text style={[styles.tableCell, { flex: 3 }]}>{t.task || t.name || t.descripcion}</Text>
                                        <Text style={[styles.tableCellCenter, styles.dangerText]}>
                                            {t.dueDate ? new Date(t.dueDate).toLocaleDateString('es-ES') : '-'}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        </View>
                    ) : (
                        <EmptyView />
                    )}

                    <Text style={styles.pageNumber} render={({ pageNumber }) => `Página ${pageNumber}`} fixed />
                </Page>
            )}

            {/* ══════════════════════════════════════════════════
                PÁGINA 5 — Resumen de Desempeño + Riesgos (Inicial)
            ══════════════════════════════════════════════════ */}
            {(ejecutado || cerrado) && resumenDesempeno && !esActividad && (
                <Page size="A4" style={styles.page}>
                    <Text style={styles.sectionTitle}>Resumen de Desempeño</Text>
                    <View style={styles.gridContainer}>
                        {[
                            { label: 'Alcance', key: 'alcance' },
                            { label: 'Hitos', key: 'hitos' },
                            { label: 'Costos', key: 'costos' },
                            { label: 'Todo', key: 'todo' },
                            { label: 'Kanban', key: 'eficiencia' },
                            { label: 'Cronograma', key: 'cronograma' },
                        ].map(({ label, key }) => (
                            <View style={styles.gridItem} key={key}>
                                <View style={styles.card}>
                                    <Text style={styles.cardTitle}>{label}</Text>
                                    <Text style={[styles.cardValue, resumenDesempeno[key] >= 1 ? styles.cardValueSuccess : styles.cardValueDanger]}>
                                        {clean(resumenDesempeno[key]?.toFixed(2))}
                                    </Text>
                                </View>
                            </View>
                        ))}
                    </View>

                    {matrixInicial ? (
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>Matriz de Calor de Riesgos (Inicial)</Text>
                            <View style={styles.matrixContainer}>
                                <View style={styles.matrixGrid}>
                                    {matrixInicial.map((row, rowIndex) => (
                                        <View key={rowIndex} style={styles.matrixRow}>
                                            {row.map((cell, colIndex) => (
                                                <View key={colIndex} style={[styles.matrixCell, getCellStyle(cell.nivel)]}>
                                                    <Text style={styles.matrixCellLabel}>{getNivelLabel(cell.nivel)}</Text>
                                                    <Text style={styles.matrixCellText}>({clean(cell.valor)})</Text>
                                                    <Text style={styles.matrixCellRiesgos}>
                                                        {cell.riesgos.length > 0
                                                            ? cell.riesgos.map(r => clean(r.id)).join(', ')
                                                            : ''}
                                                    </Text>
                                                </View>
                                            ))}
                                        </View>
                                    ))}
                                </View>
                                <View style={styles.matrixLabels}>
                                    <Text>← Probabilidad: Bajo (1) | Medio (2) | Alto (3) →</Text>
                                </View>
                                <View style={styles.legend}>
                                    <View style={styles.legendItem}><View style={[styles.legendColor, { backgroundColor: '#28a745' }]} /><Text style={styles.legendText}>Bajo (1-3)</Text></View>
                                    <View style={styles.legendItem}><View style={[styles.legendColor, { backgroundColor: '#ffc107' }]} /><Text style={styles.legendText}>Medio (4-6)</Text></View>
                                    <View style={styles.legendItem}><View style={[styles.legendColor, { backgroundColor: '#dc3545' }]} /><Text style={styles.legendText}>Alto (9)</Text></View>
                                </View>
                            </View>
                        </View>
                    ) : (
                        <EmptyView />
                    )}

                    <Text style={styles.pageNumber} render={({ pageNumber }) => `Página ${pageNumber}`} fixed />
                </Page>
            )}

            {/* ══════════════════════════════════════════════════
                PÁGINA 6 — Matriz Residual (si existe)
            ══════════════════════════════════════════════════ */}
            {matrixResidual && !esActividad && (
                <Page size="A4" style={styles.page}>
                    <Text style={styles.sectionTitle}>Matriz de Calor de Riesgos (Residual)</Text>
                    <View style={styles.matrixContainer}>
                        <View style={styles.matrixGrid}>
                            {matrixResidual.map((row, rowIndex) => (
                                <View key={rowIndex} style={styles.matrixRow}>
                                    {row.map((cell, colIndex) => (
                                        <View key={colIndex} style={[styles.matrixCell, getCellStyle(cell.nivel)]}>
                                            <Text style={styles.matrixCellLabel}>{getNivelLabel(cell.nivel)}</Text>
                                            <Text style={styles.matrixCellText}>({clean(cell.valor)})</Text>
                                            <Text style={styles.matrixCellRiesgos}>
                                                {cell.riesgos.length > 0
                                                    ? cell.riesgos.map(r => clean(r.id)).join(', ')
                                                    : ''}
                                            </Text>
                                        </View>
                                    ))}
                                </View>
                            ))}
                        </View>
                        <View style={styles.matrixLabels}>
                            <Text>← Probabilidad: Bajo (1) | Medio (2) | Alto (3) →</Text>
                        </View>
                        <View style={styles.legend}>
                            <View style={styles.legendItem}><View style={[styles.legendColor, { backgroundColor: '#28a745' }]} /><Text style={styles.legendText}>Bajo (1-3)</Text></View>
                            <View style={styles.legendItem}><View style={[styles.legendColor, { backgroundColor: '#ffc107' }]} /><Text style={styles.legendText}>Medio (4-6)</Text></View>
                            <View style={styles.legendItem}><View style={[styles.legendColor, { backgroundColor: '#dc3545' }]} /><Text style={styles.legendText}>Alto (9)</Text></View>
                        </View>
                    </View>
                    <View style={[styles.section, { marginTop: 10 }]}>
                        <Text style={{ fontSize: 9, fontStyle: 'italic' }}>
                            Riesgos con plan completado: {(riesgosList || []).filter(r => r.completado).length} de {(riesgosList || []).length}
                        </Text>
                    </View>
                    <Text style={styles.pageNumber} render={({ pageNumber }) => `Página ${pageNumber}`} fixed />
                </Page>
            )}

            {/* ══════════════════════════════════════════════════
                PÁGINA FINAL — Lecciones, Conclusiones, Próximos Pasos
            ══════════════════════════════════════════════════ */}
            <Page size="A4" style={styles.page}>
                {esPrograma && (beneficiosListaPdf.length > 0 || kpiOkrListaPdf.length > 0) && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Beneficios del Programa (hasta la fecha del informe)</Text>
                        <Text style={{ fontSize: 8, color: '#666', marginBottom: 4 }}>
                            Fecha del informe: {informe.fecha_informe
                                ? new Date(String(informe.fecha_informe).slice(0, 10) + 'T00:00:00').toLocaleDateString('es-ES')
                                : '-'}
                        </Text>

                        {beneficiosListaPdf.length > 0 && (
                            <View style={styles.table}>
                                <View style={styles.tableHeader}>
                                    <Text style={[styles.tableCellHeader, { flex: 1.6 }]}>Objetivo estratégico</Text>
                                    <Text style={[styles.tableCellHeader, { flex: 2.2 }]}>Beneficio</Text>
                                    <Text style={styles.tableCellHeaderCenter}>Fecha límite</Text>
                                    <Text style={styles.tableCellHeaderCenter}>Cumplimiento</Text>
                                </View>
                                {beneficiosListaPdf.map((b, i) => (
                                    <View key={`ben-${i}`} style={i % 2 === 0 ? styles.tableRow : styles.tableRowAlt}>
                                        <Text style={[styles.tableCell, { flex: 1.6, fontSize: 7 }]}>{b.objetivo}</Text>
                                        <Text style={[styles.tableCell, { flex: 2.2, fontSize: 7 }]}>{b.descripcion}</Text>
                                        <Text style={styles.tableCellCenter}>
                                            {b.deadline ? new Date(b.deadline + 'T00:00:00').toLocaleDateString('es-ES') : '-'}
                                        </Text>
                                        <Text style={styles.tableCellCenter}>
                                            {b.cumplido
                                                ? `Cumplido${b.fechaCumplimiento
                                                    ? ' ' + new Date(b.fechaCumplimiento + 'T00:00:00').toLocaleDateString('es-ES')
                                                    : ''}`
                                                : 'Pendiente'}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        )}

                        {kpiOkrListaPdf.length > 0 && (
                            <>
                                <Text style={[styles.sectionTitle, { marginTop: 10, fontSize: 11 }]}>KPI / OKR</Text>
                                <View style={styles.table}>
                                    <View style={styles.tableHeader}>
                                        <Text style={[styles.tableCellHeader, { flex: 1.3, fontSize: 7 }]}>Objetivo</Text>
                                        <Text style={[styles.tableCellHeader, { flex: 1.2, fontSize: 7 }]}>Beneficio</Text>
                                        <Text style={[styles.tableCellHeaderCenter, { flex: 0.5, fontSize: 7 }]}>Tipo</Text>
                                        <Text style={[styles.tableCellHeader, { flex: 1.5, fontSize: 7 }]}>Indicador</Text>
                                        <Text style={[styles.tableCellHeaderCenter, { flex: 0.9, fontSize: 7 }]}>Meta</Text>
                                        <Text style={[styles.tableCellHeaderCenter, { flex: 0.8, fontSize: 7 }]}>Último valor</Text>
                                        <Text style={[styles.tableCellHeaderCenter, { flex: 0.8, fontSize: 7 }]}>Fecha</Text>
                                        <Text style={[styles.tableCellHeader, { flex: 1.2, fontSize: 7 }]}>Responsables</Text>
                                        <Text style={[styles.tableCellHeaderCenter, { flex: 0.9, fontSize: 7 }]}>Estado</Text>
                                    </View>
                                    {kpiOkrListaPdf.map((kpi, i) => (
                                        <View key={`kpi-${i}`} style={i % 2 === 0 ? styles.tableRow : styles.tableRowAlt}>
                                            <Text style={[styles.tableCell, { flex: 1.3, fontSize: 7 }]}>{kpi.objetivo}</Text>
                                            <Text style={[styles.tableCell, { flex: 1.2, fontSize: 7 }]}>{kpi.beneficio}</Text>
                                            <Text style={[styles.tableCellCenter, { flex: 0.5, fontSize: 7 }]}>{kpi.tipo}</Text>
                                            <Text style={[styles.tableCell, { flex: 1.5, fontSize: 7 }]}>{kpi.nombre}</Text>
                                            <Text style={[styles.tableCellCenter, { flex: 0.9, fontSize: 7 }]}>
                                                {kpi.meta}{kpi.sentido === '<=' ? ' (≤)' : ' (≥)'}
                                            </Text>
                                            <Text style={[styles.tableCellCenter, { flex: 0.8, fontSize: 7 }]}>
                                                {kpi.estado.valor !== null ? kpi.estado.valor : '-'}
                                            </Text>
                                            <Text style={[styles.tableCellCenter, { flex: 0.8, fontSize: 7 }]}>
                                                {kpi.estado.fecha
                                                    ? new Date(kpi.estado.fecha + 'T00:00:00').toLocaleDateString('es-ES')
                                                    : '-'}
                                            </Text>
                                            <Text style={[styles.tableCell, { flex: 1.2, fontSize: 7 }]}>
                                                {nombresResponsables(kpi.responsables)}
                                            </Text>
                                            <Text style={[styles.tableCellCenter, { flex: 0.9, fontSize: 7 }]}>
                                                {kpi.estado.label}
                                            </Text>
                                        </View>
                                    ))}
                                </View>
                                <Text style={{ fontSize: 7, color: '#666', marginTop: 3 }}>
                                    El estado se calcula con la última medición registrada hasta la fecha del informe.
                                </Text>
                            </>
                        )}
                    </View>
                )}

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Lecciones Aprendidas (hasta la fecha del informe)</Text>
                    {leccionesLista.length > 0 ? (
                        <View style={styles.table}>
                            <View style={styles.tableHeader}>
                                <Text style={[styles.tableCellHeader, { flex: 0.8 }]}>Fecha</Text>
                                <Text style={[styles.tableCellHeader, { flex: 1.8 }]}>Título</Text>
                                <Text style={styles.tableCellHeaderCenter}>Categoría</Text>
                                <Text style={styles.tableCellHeaderCenter}>Tipo</Text>
                                <Text style={[styles.tableCellHeader, { flex: 1.2 }]}>Autor</Text>
                                <Text style={[styles.tableCellHeader, { flex: 2.5 }]}>Descripción / Acción</Text>
                            </View>
                            {leccionesLista.map((l, i) => (
                                <View key={l.id || i} style={i % 2 === 0 ? styles.tableRow : styles.tableRowAlt}>
                                    <Text style={[styles.tableCell, { flex: 0.8 }]}>
                                        {l.fecha
                                            ? new Date(l.fecha).toLocaleDateString('es-ES')
                                            : (l.creadoEn ? new Date(l.creadoEn).toLocaleDateString('es-ES') : '-')}
                                    </Text>
                                    <Text style={[styles.tableCell, { flex: 1.8 }]}>{l.titulo || '(Sin título)'}</Text>
                                    <Text style={styles.tableCellCenter}>{l.categoria || '-'}</Text>
                                    <Text style={styles.tableCellCenter}>
                                        {l.tipo === 'positiva' ? 'Positiva' : l.tipo === 'negativa' ? 'Negativa' : 'Mejora'}
                                    </Text>
                                    <Text style={[styles.tableCell, { flex: 1.2 }]}>{l.autorNombre || '-'}</Text>
                                    <Text style={[styles.tableCell, { flex: 2.5, fontSize: 7 }]}>{l.descripcion || '-'}</Text>
                                </View>
                            ))}
                        </View>
                    ) : leccionesTexto ? (
                        <View style={styles.textBlock}>
                            <Text>{leccionesTexto}</Text>
                        </View>
                    ) : (
                        <View style={styles.textBlock}>
                            <Text>Sin lecciones registradas hasta la fecha del informe.</Text>
                        </View>
                    )}
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Conclusiones del Informe</Text>
                    <View style={styles.textBlock}><Text>{clean(informe.conclusiones)}</Text></View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Próximos Pasos</Text>
                    <View style={styles.textBlock}><Text>{clean(informe.proximos_pasos)}</Text></View>
                </View>

                {mostrarRecomendacionesIa ? (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Recomendaciones de IA (NOVA)</Text>
                        <View style={styles.textBlock}>
                            <Text>{clean(informe.recomendaciones_ia)}</Text>
                        </View>
                    </View>
                ) : (
                    <EmptyView />
                )}

                {mostrarPlanIa ? (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>¿Qué hacemos ahora? — Sugerencias de IA (NOVA)</Text>
                        <View style={styles.textBlock}>
                            <Text>{clean(informe.plan_sugerido_ia)}</Text>
                        </View>
                    </View>
                ) : (
                    <EmptyView />
                )}

                <Text style={styles.footer}>
                    {`Documento generado automáticamente el ${new Date().toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' })}`}
                </Text>
                <Text style={styles.pageNumber} render={({ pageNumber }) => `Página ${pageNumber}`} fixed />
            </Page>
        </Document>
    );
};

export default InformeAvancePdf;