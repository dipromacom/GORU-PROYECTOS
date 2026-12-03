import React, { useEffect, useMemo } from 'react';
import { connect } from 'react-redux';
import { useHistory } from 'react-router-dom';
import { ProgressBar, Row, Col, Table, Card, Button, Badge } from 'react-bootstrap';
import moment from 'moment';
import { actions as programaActions, selectors as programaSelectors } from '../../reducers/programa';

const ESTADO_META = {
    C: { label: 'Creado', variant: 'secondary' },
    S: { label: 'Iniciado', variant: 'warning' },
    P: { label: 'Planificado', variant: 'primary' },
    X: { label: 'Ejecutado', variant: 'success' },
    E: { label: 'Cerrado', variant: 'dark' },
};

const normalizarEntregables = (valor) => {
    let lista = valor;
    if (typeof lista === 'string') {
        try {
            lista = JSON.parse(lista);
        } catch (e) {
            lista = [];
        }
    }
    if (!Array.isArray(lista)) return [];
    return lista
        .map((item, idx) => {
            if (typeof item === 'string') {
                return {
                    key: `e-${idx}-${item}`,
                    nombre: item,
                    completado: false,
                    deadline: null,
                    fecha_entregable: null,
                };
            }
            if (!item || typeof item !== 'object') return null;
            return {
                ...item,
                key: `e-${idx}-${item.nombre || item.id || ''}`,
                nombre: item.nombre || item.descripcion || item.name || 'Entregable',
                completado: !!item.completado,
            };
        })
        .filter(Boolean);
};

const fechaValida = (fecha) => (fecha ? moment(fecha) : null);

/**
 * Alcance consolidado de un programa: agrega los entregables de todos sus
 * proyectos hijos en modo lectura. La edición se hace en el alcance de cada
 * proyecto.
 */
function AlcanceProgramaConsolidado({
    dispatch,
    programaId,
    proyectosPrograma,
    ejecutado,
    cerrado,
    onSummaryChange = () => { },
    onPerformanceChange = () => { },
}) {
    const history = useHistory();

    useEffect(() => {
        if (programaId) {
            dispatch(programaActions.getProyectosPrograma(programaId));
        }
    }, [programaId, dispatch]);

    const proyectos = useMemo(() => {
        const lista = (Array.isArray(proyectosPrograma) ? proyectosPrograma : [])
            .filter((p) => p.programa_id === undefined || p.programa_id === null || String(p.programa_id) === String(programaId));
        return lista.map((p) => {
            const entregables = normalizarEntregables(p.alcance_entregables);
            const completados = entregables.filter((e) => e.completado).length;
            return {
                id: p.id,
                nombre: p.nombre,
                estado: p.estado,
                entregables,
                completados,
                total: entregables.length,
            };
        });
    }, [proyectosPrograma, programaId]);

    const resumen = useMemo(() => {
        const todos = [];
        proyectos.forEach((p) => {
            p.entregables.forEach((e) => todos.push({ ...e, proyectoId: p.id, proyectoNombre: p.nombre }));
        });
        const total = todos.length;
        const completados = todos.filter((e) => e.completado).length;
        const porcentaje = total > 0 ? Math.round((completados / total) * 100) : 0;
        const hoy = moment().startOf('day');

        const exitosos = todos.filter((e) => {
            if (!e.completado) return false;
            const fechaEntrega = fechaValida(e.fecha_entregable);
            const deadline = fechaValida(e.deadline);
            if (!fechaEntrega || !deadline) return false;
            return fechaEntrega.isSameOrBefore(deadline, 'day');
        }).length;
        const deberianEstar = todos.filter((e) => {
            const deadline = fechaValida(e.deadline);
            return deadline && deadline.isSameOrBefore(hoy, 'day');
        }).length;

        let desempeno;
        if (deberianEstar === 0) {
            desempeno = exitosos > 0 ? 2 : 1;
        } else {
            desempeno = Math.min(Number((exitosos / deberianEstar).toFixed(2)), 2);
        }

        const retrasados = todos.filter((e) => {
            const deadline = fechaValida(e.deadline);
            return !e.completado && deadline && deadline.isBefore(hoy, 'day');
        }).length;

        return { total, completados, porcentaje, desempeno, retrasados };
    }, [proyectos]);

    useEffect(() => {
        if (ejecutado || cerrado) {
            onSummaryChange('alcance', resumen.porcentaje);
            onSummaryChange('alcanceDesempeno', resumen.desempeno);
            onPerformanceChange('alcance', resumen.desempeno);
        }
    }, [resumen.porcentaje, resumen.desempeno, ejecutado, cerrado, onPerformanceChange, onSummaryChange]);

    const proyectosConEntregables = proyectos.filter((p) => p.total > 0);

    return (
        <div className="border rounded p-4 bg-white shadow-sm">
            <div className="d-flex flex-wrap justify-content-between align-items-center mb-3">
                <div>
                    <h4 className="m-0 fw-bold">
                        <i className="bi bi-diagram-3 me-2" />
                        Alcance del Programa
                    </h4>
                    <small className="text-muted">
                        Consolidado de los entregables de los {proyectos.length} proyecto
                        {proyectos.length === 1 ? '' : 's'} del programa. La edición se realiza en el alcance de cada proyecto.
                    </small>
                </div>
                <Badge variant="light" className="border text-muted">
                    <i className="bi bi-lock me-1" />
                    Solo lectura
                </Badge>
            </div>

            {resumen.total > 0 && (
                <Row className="mb-4">
                    <Col md={3} className="mb-3">
                        <div className="d-flex justify-content-between align-items-center">
                            <span className="fw-bold small text-uppercase">Entregables</span>
                        </div>
                        <h4 className="mb-0">{resumen.completados} / {resumen.total}</h4>
                        <small className="text-muted">Completados</small>
                    </Col>
                    <Col md={3} className="mb-3">
                        <div className="d-flex justify-content-between align-items-center">
                            <span className="fw-bold small text-uppercase">Progreso</span>
                            <span className="fw-bold text-primary small">{resumen.porcentaje}%</span>
                        </div>
                        <ProgressBar now={resumen.porcentaje} style={{ height: '20px' }} />
                    </Col>
                    <Col md={3} className="mb-3">
                        <div className="d-flex justify-content-between align-items-center">
                            <span className="fw-bold small text-uppercase">Desempeño</span>
                            <span className={`fw-bold small text-${resumen.desempeno >= 1 ? 'success' : resumen.desempeno >= 0.8 ? 'warning' : 'danger'}`}>
                                {resumen.desempeno.toFixed(2)}
                            </span>
                        </div>
                        <ProgressBar
                            now={Math.min(resumen.desempeno * 100, 100)}
                            variant={resumen.desempeno >= 1 ? 'success' : resumen.desempeno >= 0.8 ? 'warning' : 'danger'}
                            style={{ height: '20px' }}
                        />
                        <small className="text-muted d-block">Entregables a tiempo</small>
                    </Col>
                    <Col md={3} className="mb-3">
                        <div className="d-flex justify-content-between align-items-center">
                            <span className="fw-bold small text-uppercase">Retrasados</span>
                        </div>
                        <h4 className={`mb-0 ${resumen.retrasados > 0 ? 'text-danger' : 'text-success'}`}>
                            {resumen.retrasados}
                        </h4>
                        <small className="text-muted">Con fecha vencida y sin completar</small>
                    </Col>
                </Row>
            )}

            {proyectos.length === 0 && (
                <p className="text-muted mb-0">
                    Este programa aún no tiene proyectos asignados. Use los botones de arriba para agregar o crear uno.
                </p>
            )}

            {proyectos.length > 0 && proyectosConEntregables.length === 0 && (
                <p className="text-muted mb-0">
                    Los proyectos del programa todavía no tienen entregables definidos en su alcance.
                </p>
            )}

            {proyectosConEntregables.map((p) => {
                const meta = ESTADO_META[p.estado] || { label: p.estado, variant: 'secondary' };
                const pct = p.total > 0 ? Math.round((p.completados / p.total) * 100) : 0;
                return (
                    <Card className="mb-3" key={p.id}>
                        <Card.Header className="d-flex flex-wrap justify-content-between align-items-center gap-2 bg-white">
                            <div>
                                <span className="fw-bold">{p.nombre}</span>
                                <Badge variant={meta.variant} className="ms-2">{meta.label}</Badge>
                                <span className="text-muted small ms-2">{p.completados} / {p.total} entregables ({pct}%)</span>
                            </div>
                            <Button
                                variant="outline-primary"
                                size="sm"
                                onClick={() => history.push(`/projects/${p.id}`)}
                            >
                                <i className="bi bi-box-arrow-up-right me-1" />
                                Ver proyecto
                            </Button>
                        </Card.Header>
                        <Card.Body className="p-0">
                            <Table responsive hover size="sm" className="mb-0">
                                <thead>
                                    <tr>
                                        <th>Entregable</th>
                                        <th className="text-center" style={{ width: 130 }}>Fecha límite</th>
                                        <th className="text-center" style={{ width: 130 }}>Fecha entrega</th>
                                        <th className="text-center" style={{ width: 110 }}>Estado</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {p.entregables.map((e) => {
                                        const deadline = fechaValida(e.deadline);
                                        const entrega = fechaValida(e.fecha_entregable);
                                        const vencido = !e.completado && deadline && deadline.isBefore(moment().startOf('day'), 'day');
                                        return (
                                            <tr key={e.key}>
                                                <td className={e.completado ? 'text-muted' : ''}>{e.nombre}</td>
                                                <td className={`text-center ${vencido ? 'text-danger fw-bold' : ''}`}>
                                                    {deadline ? deadline.format('DD/MM/YYYY') : '—'}
                                                </td>
                                                <td className="text-center">
                                                    {entrega ? entrega.format('DD/MM/YYYY') : '—'}
                                                </td>
                                                <td className="text-center">
                                                    {e.completado ? (
                                                        <Badge variant="success">Completado</Badge>
                                                    ) : vencido ? (
                                                        <Badge variant="danger">Retrasado</Badge>
                                                    ) : (
                                                        <Badge variant="secondary">Pendiente</Badge>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </Table>
                        </Card.Body>
                    </Card>
                );
            })}
        </div>
    );
}

const mapStateToProps = (state) => ({
    proyectosPrograma: programaSelectors.getProyectosPrograma(state),
});

export default connect(mapStateToProps)(AlcanceProgramaConsolidado);