export const TIPOS_KPI_OKR = [
    { value: 'KPI', label: 'KPI' },
    { value: 'OKR', label: 'OKR' },
];

export const MAX_KPI_OKR_POR_OBJETIVO = 5;

const aNumero = (valor) => {
    if (valor === null || valor === undefined || valor === '') return null;
    const numero = parseFloat(String(valor).replace(',', '.'));
    return Number.isNaN(numero) ? null : numero;
};

const normalizarTexto = (valor) => String(valor === null || valor === undefined ? '' : valor)
    .trim()
    .toLowerCase();

export const fechaComoTexto = (fecha) => {
    if (!fecha) return null;
    if (typeof fecha === 'string') return fecha.slice(0, 10);
    const fechaDate = new Date(fecha);
    if (Number.isNaN(fechaDate.getTime())) return null;
    return fechaDate.toISOString().slice(0, 10);
};

// Fecha local (no UTC) para que una medición de hoy no quede como "futura" en las primeras horas del día.
export const fechaHoy = () => {
    const ahora = new Date();
    const anio = ahora.getFullYear();
    const mes = String(ahora.getMonth() + 1).padStart(2, '0');
    const dia = String(ahora.getDate()).padStart(2, '0');
    return `${anio}-${mes}-${dia}`;
};

const fechaDeMedicion = (item) => {
    if (!item || typeof item !== 'object') return null;
    return fechaComoTexto(item.fecha || item.fecha_medicion || item.fechaValor);
};

export const ultimoValorHasta = (valores = [], fechaLimite = null) => {
    const fechaTope = fechaComoTexto(fechaLimite);
    const mediciones = (Array.isArray(valores) ? valores : [])
        .map((item) => ({ item: item, fecha: fechaDeMedicion(item) }))
        .filter((entry) => entry.fecha && (!fechaTope || entry.fecha <= fechaTope))
        .sort((a, b) => a.fecha.localeCompare(b.fecha));
    return mediciones.length ? mediciones[mediciones.length - 1].item : null;
};

const medicionesHasta = (kpi = {}, fechaLimite = null) => {
    const fechaTope = fechaComoTexto(fechaLimite);
    const historial = kpi.valores || kpi.mediciones || kpi.historial || [];
    const mediciones = (Array.isArray(historial) ? historial : [])
        .map((item) => ({ item: item, fecha: fechaDeMedicion(item) }))
        .filter((entry) => entry.fecha && (!fechaTope || entry.fecha <= fechaTope))
        .sort((a, b) => a.fecha.localeCompare(b.fecha));

    if (!mediciones.length && (kpi.valorActual || kpi.valor_actual) && (kpi.fecha || kpi.fecha_medicion)) {
        const item = {
            valor: kpi.valorActual || kpi.valor_actual,
            fecha: kpi.fecha || kpi.fecha_medicion,
            observacion: '',
        };
        const fecha = fechaDeMedicion(item);
        if (fecha && (!fechaTope || fecha <= fechaTope)) mediciones.push({ item, fecha });
    }

    return mediciones;
};

export const tendenciaKpi = (kpi = {}, fechaInforme = null) => {
    const mediciones = medicionesHasta(kpi, fechaInforme);
    const base = mediciones.length ? mediciones[0].item.valor : null;
    const actual = mediciones.length ? mediciones[mediciones.length - 1].item.valor : null;

    if (mediciones.length < 2) {
        return { key: 'sinDatos', label: 'Sin tendencia', icon: 'bi-dash', base, actual, diferencia: null };
    }

    const baseNumero = aNumero(base);
    const actualNumero = aNumero(actual);

    if (baseNumero !== null && actualNumero !== null) {
        const diferencia = actualNumero - baseNumero;
        if (diferencia > 0) return { key: 'sube', label: 'Sube', icon: 'bi-arrow-up-right', base, actual, diferencia };
        if (diferencia < 0) return { key: 'baja', label: 'Baja', icon: 'bi-arrow-down-right', base, actual, diferencia };
        return { key: 'estable', label: 'Estable', icon: 'bi-arrow-right', base, actual, diferencia: 0 };
    }

    const baseTexto = normalizarTexto(base);
    const actualTexto = normalizarTexto(actual);
    return {
        key: baseTexto === actualTexto ? 'estable' : 'cambia',
        label: baseTexto === actualTexto ? 'Estable' : 'Cambia',
        icon: baseTexto === actualTexto ? 'bi-arrow-right' : 'bi-arrow-left-right',
        base,
        actual,
        diferencia: null,
    };
};

export const kpisDeBeneficio = (objetivo = {}, beneficio = null) => {
    if (!objetivo || !beneficio || !beneficio.id) return [];
    return (Array.isArray(objetivo.kpis) ? objetivo.kpis : [])
        .filter((kpi) => kpi && String(kpi.beneficioId) === String(beneficio.id));
};

export const kpisSinBeneficio = (objetivo = {}) => {
    const ids = (Array.isArray(objetivo.beneficios) ? objetivo.beneficios : [])
        .map((beneficio) => beneficio && beneficio.id ? String(beneficio.id) : null)
        .filter(Boolean);
    return (Array.isArray(objetivo.kpis) ? objetivo.kpis : [])
        .filter((kpi) => kpi && (!kpi.beneficioId || ids.indexOf(String(kpi.beneficioId)) < 0));
};

export const calcularEstadoKpi = (kpi = {}, fechaInforme = null) => {
    const historial = kpi.valores || kpi.mediciones || kpi.historial || [];
    let ultimo = ultimoValorHasta(historial, fechaInforme);

    // Compatibilidad: si se cargó "valor actual" y "fecha" en el alta, se toman como primera medición.
    if (!ultimo && (kpi.valorActual || kpi.valor_actual) && (kpi.fecha || kpi.fecha_medicion)) {
        ultimo = {
            valor: kpi.valorActual || kpi.valor_actual,
            fecha: kpi.fecha || kpi.fecha_medicion,
            observacion: '',
        };
        if (!ultimoValorHasta([ultimo], fechaInforme)) ultimo = null;
    }

    if (!ultimo) {
        return {
            key: 'sinMedicion',
            label: 'Sin medición',
            variant: 'secondary',
            valor: null,
            fecha: null,
        };
    }

    const metaNumero = aNumero(kpi.meta);
    const valorNumero = aNumero(ultimo.valor);
    let cumplido;

    if (metaNumero !== null && valorNumero !== null) {
        cumplido = kpi.sentido === '<='
            ? valorNumero <= metaNumero
            : valorNumero >= metaNumero;
    } else {
        cumplido = normalizarTexto(ultimo.valor) === normalizarTexto(kpi.meta);
    }

    return {
        key: cumplido ? 'cumplido' : 'enProgreso',
        label: cumplido ? 'Cumplido' : 'En progreso',
        variant: cumplido ? 'success' : 'warning',
        valor: ultimo.valor,
        fecha: ultimo.fecha,
    };
};

export const beneficiosPlanos = (beneficios = []) => {
    const resultado = [];
    (Array.isArray(beneficios) ? beneficios : []).forEach((objetivo) => {
        if (!objetivo) return;
        (Array.isArray(objetivo.beneficios) ? objetivo.beneficios : []).forEach((beneficio) => {
            resultado.push({
                objetivo: objetivo.objetivoEstrategico || '-',
                descripcion: beneficio.descripcion || '-',
                deadline: beneficio.deadline || null,
                cumplido: !!beneficio.cumplido,
                fechaCumplimiento: beneficio.fechaCumplimiento || null,
            });
        });
    });
    return resultado;
};

export const kpisPlanosHastaFecha = (beneficios = [], fechaInforme = null) => {
    const resultado = [];
    (Array.isArray(beneficios) ? beneficios : []).forEach((objetivo) => {
        if (!objetivo) return;
        const beneficioPorId = {};
        (Array.isArray(objetivo.beneficios) ? objetivo.beneficios : []).forEach((beneficio) => {
            if (beneficio && beneficio.id) {
                beneficioPorId[String(beneficio.id)] = beneficio.descripcion || '-';
            }
        });
        (Array.isArray(objetivo.kpis) ? objetivo.kpis : []).forEach((kpi) => {
            if (!kpi) return;
            const beneficioId = kpi.beneficioId ? String(kpi.beneficioId) : null;
            resultado.push({
                objetivo: objetivo.objetivoEstrategico || '-',
                beneficio: beneficioId && beneficioPorId[beneficioId] ? beneficioPorId[beneficioId] : '-',
                tipo: kpi.tipo || 'KPI',
                nombre: kpi.nombre || '-',
                meta: kpi.meta || '-',
                sentido: kpi.sentido || '>=',
                responsables: Array.isArray(kpi.responsables) ? kpi.responsables : [],
                estado: calcularEstadoKpi(kpi, fechaInforme),
            });
        });
    });
    return resultado;
};

export const nombresResponsables = (responsables = []) => {
    const nombres = (Array.isArray(responsables) ? responsables : [])
        .map((item) => (item && item.nombre ? item.nombre : ''))
        .filter(Boolean);
    return nombres.length ? nombres.join(', ') : '-';
};
