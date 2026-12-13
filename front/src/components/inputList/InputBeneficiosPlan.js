import React, { useState } from 'react';
import { Button, Form, ListGroup, Row, Col, Dropdown, ButtonGroup, Badge, Alert } from 'react-bootstrap';
import moment from 'moment';
import { v4 as uuidv4 } from 'uuid';
import { TIPOS_KPI_OKR, MAX_KPI_OKR_POR_OBJETIVO, fechaHoy, calcularEstadoKpi, tendenciaKpi, kpisDeBeneficio, kpisSinBeneficio } from '../../libs/kpiOkr';

// ── Dropdown de dueño ─────────────────────────────────────────────────────────
const DuenoDropdown = ({ interesados, value, onChange, disabled }) => {
    const seleccionado = interesados.find(i => String(i.id) === String(value));
    const label = seleccionado?.nombre_interesado || "Asignar dueño";
    return (
        <Dropdown as={ButtonGroup} onSelect={disabled ? null : onChange} className="w-100">
            <Dropdown.Toggle variant="outline-secondary" size="sm" disabled={disabled}
                style={{ fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                <i className="bi bi-person me-1" />{label}
            </Dropdown.Toggle>
            <Dropdown.Menu>
                <Dropdown.Item eventKey=""><span className="text-muted fst-italic">Sin dueño</span></Dropdown.Item>
                <Dropdown.Divider />
                {interesados.length === 0
                    ? <Dropdown.Item disabled>No hay interesados definidos</Dropdown.Item>
                    : interesados.map(i => (
                        <Dropdown.Item key={i.id} eventKey={String(i.id)}>{i.nombre_interesado}</Dropdown.Item>
                    ))
                }
            </Dropdown.Menu>
        </Dropdown>
    );
};

// ── Componente principal ──────────────────────────────────────────────────────
// Selector compacto de responsables: evita el select multiple alto que desalineaba el formulario.
const ResponsablesDropdown = ({ interesados, value, onChange, disabled }) => {
    const seleccionados = (value || []).map(String);
    const label = seleccionados.length
        ? `${seleccionados.length} responsable${seleccionados.length === 1 ? '' : 'es'}`
        : 'Sin responsables';
    const alternar = (id) => {
        const key = String(id);
        onChange(seleccionados.indexOf(key) >= 0
            ? seleccionados.filter(item => item !== key)
            : [...seleccionados, key]);
    };
    return (
        <Dropdown as={ButtonGroup} className="w-100">
            <Dropdown.Toggle variant="outline-secondary" size="sm" disabled={disabled}
                className="w-100 text-truncate" style={{ fontSize: '0.8rem' }}
                title={seleccionados.map((id) => {
                    const item = (interesados || []).find(i => String(i.id) === id);
                    return item ? item.nombre_interesado : id;
                }).join(', ') || 'Sin responsables'}>
                <i className="bi bi-people me-1" />{label}
            </Dropdown.Toggle>
            <Dropdown.Menu style={{ maxHeight: 220, overflowY: 'auto' }}>
                {(interesados || []).length === 0
                    ? <Dropdown.Item disabled>No hay interesados definidos</Dropdown.Item>
                    : (interesados || []).map(item => (
                        <Dropdown.Item key={item.id} as="div" onClick={e => e.stopPropagation()}>
                            <Form.Check
                                type="checkbox"
                                checked={seleccionados.indexOf(String(item.id)) >= 0}
                                onChange={() => alternar(item.id)}
                                label={item.nombre_interesado}
                            />
                        </Dropdown.Item>
                    ))
                }
            </Dropdown.Menu>
        </Dropdown>
    );
};

const InputBeneficiosPlan = ({ beneficiosList, setBeneficiosList, disabled, interesados = [] }) => {
    const [newObjetivo, setNewObjetivo] = useState('');
    const [newDuenoId, setNewDuenoId] = useState('');
    const [newBeneficio, setNewBeneficio] = useState('');
    const [newDeadline, setNewDeadline] = useState('');
    const [selectedObjetivoIndex, setSelectedObjetivoIndex] = useState(null);
    const [selectedBeneficioIndex, setSelectedBeneficioIndex] = useState(null);
    const [newKpiTipo, setNewKpiTipo] = useState('KPI');
    const [newKpiNombre, setNewKpiNombre] = useState('');
    const [newKpiMeta, setNewKpiMeta] = useState('');
    const [newKpiSentido, setNewKpiSentido] = useState('>=');
    const [newKpiValor, setNewKpiValor] = useState('');
    const [newKpiFecha, setNewKpiFecha] = useState('');
    const [newKpiResponsables, setNewKpiResponsables] = useState([]);

    const handleAddObjetivo = () => {
        if (!newObjetivo.trim()) return;
        const nuevoIndex = (beneficiosList || []).length;
        setBeneficiosList([...(beneficiosList || []), {
            objetivoEstrategico: newObjetivo.trim(),
            duenoId: newDuenoId || null,
            beneficios: [],
        }]);
        setSelectedObjetivoIndex(nuevoIndex);
        setSelectedBeneficioIndex(null);
        setNewObjetivo(''); setNewDuenoId('');
    };

    const handleSelectObjetivo = (index) => {
        setSelectedObjetivoIndex(index);
        setSelectedBeneficioIndex(null);
    };

    const handleSelectBeneficio = (objetivoIndex, beneficioIndex) => {
        setSelectedObjetivoIndex(objetivoIndex);
        setSelectedBeneficioIndex(beneficioIndex);
    };

    const handleDeleteObjetivo = (index) => {
        setBeneficiosList((beneficiosList || []).filter((_, i) => i !== index));
        if (selectedObjetivoIndex === null) return;
        if (index === selectedObjetivoIndex) {
            setSelectedObjetivoIndex(null);
            setSelectedBeneficioIndex(null);
        } else if (index < selectedObjetivoIndex) {
            setSelectedObjetivoIndex(selectedObjetivoIndex - 1);
        }
    };

    const handleAddBeneficio = () => {
        if (selectedObjetivoIndex === null || !newBeneficio.trim()) return;
        const objetivoSeleccionado = (beneficiosList || [])[selectedObjetivoIndex] || {};
        const nuevoBeneficioIndex = (objetivoSeleccionado.beneficios || []).length;
        setBeneficiosList((beneficiosList || []).map((obj, i) => {
            if (i !== selectedObjetivoIndex) return obj;
            return {
                ...obj,
                beneficios: [...(obj.beneficios || []), {
                    id: uuidv4(),
                    descripcion: newBeneficio.trim(),
                    deadline: newDeadline || null,
                    cumplido: false,
                    fechaCumplimiento: null,
                }],
            };
        }));
        setSelectedBeneficioIndex(nuevoBeneficioIndex);
        setNewBeneficio(''); setNewDeadline('');
    };

    const handleDeleteBeneficio = (objIdx, benIdx) => {
        setBeneficiosList((beneficiosList || []).map((obj, i) => {
            if (i !== objIdx) return obj;
            return { ...obj, beneficios: (obj.beneficios || []).filter((_, j) => j !== benIdx) };
        }));
        if (objIdx !== selectedObjetivoIndex || selectedBeneficioIndex === null) return;
        if (benIdx === selectedBeneficioIndex) {
            setSelectedBeneficioIndex(null);
        } else if (benIdx < selectedBeneficioIndex) {
            setSelectedBeneficioIndex(selectedBeneficioIndex - 1);
        }
    };

    const handleDeadlineChange = (objIdx, benIdx, value) => {
        setBeneficiosList((beneficiosList || []).map((obj, i) => {
            if (i !== objIdx) return obj;
            return {
                ...obj,
                beneficios: obj.beneficios.map((b, j) =>
                    j === benIdx ? { ...b, deadline: value || null } : b
                ),
            };
        }));
    };

    const getNombreDueno = (id) =>
        interesados.find(i => String(i.id) === String(id))?.nombre_interesado || null;

    const kpisDelSeleccionado = selectedObjetivoIndex !== null
        ? ((beneficiosList || [])[selectedObjetivoIndex] || {}).kpis || []
        : [];

    const limpiarCamposKpi = () => {
        setNewKpiTipo('KPI');
        setNewKpiNombre('');
        setNewKpiMeta('');
        setNewKpiSentido('>=');
        setNewKpiValor('');
        setNewKpiFecha('');
        setNewKpiResponsables([]);
    };

    const handleAddKpi = () => {
        if (selectedObjetivoIndex === null || selectedBeneficioIndex === null || disabled || !newKpiNombre.trim()) return;
        if (kpisDelSeleccionado.length >= MAX_KPI_OKR_POR_OBJETIVO) return;

        const objetivoSeleccionado = (beneficiosList || [])[selectedObjetivoIndex] || {};
        let beneficiosActualizados = objetivoSeleccionado.beneficios || [];
        const beneficioSeleccionado = beneficiosActualizados[selectedBeneficioIndex];
        if (!beneficioSeleccionado) return;
        const beneficioId = beneficioSeleccionado.id || uuidv4();
        if (!beneficioSeleccionado.id) {
            beneficiosActualizados = beneficiosActualizados.map((item, index) =>
                index === selectedBeneficioIndex ? { ...item, id: beneficioId } : item
            );
        }

        const responsables = newKpiResponsables.map((id) => ({
            id: Number(id),
            nombre: getNombreDueno(id) || '',
        }));
        const valores = newKpiValor.trim()
            ? [{
                fecha: newKpiFecha || fechaHoy(),
                valor: newKpiValor.trim(),
                observacion: '',
            }]
            : [];

        setBeneficiosList((beneficiosList || []).map((obj, i) => {
            if (i !== selectedObjetivoIndex) return obj;
            return {
                ...obj,
                beneficios: beneficiosActualizados,
                kpis: [...(obj.kpis || []), {
                    id: uuidv4(),
                    beneficioId,
                    tipo: newKpiTipo,
                    nombre: newKpiNombre.trim(),
                    meta: newKpiMeta.trim(),
                    sentido: newKpiSentido,
                    responsables,
                    valores,
                }],
            };
        }));
        limpiarCamposKpi();
    };

    const handleDeleteKpi = (objIdx, kpiIdx) => {
        setBeneficiosList((beneficiosList || []).map((obj, i) => {
            if (i !== objIdx) return obj;
            return { ...obj, kpis: (obj.kpis || []).filter((_, j) => j !== kpiIdx) };
        }));
    };

    const handleChangeKpiBeneficio = (objIdx, kpiIdx, valor) => {
        setBeneficiosList((beneficiosList || []).map((obj, i) => {
            if (i !== objIdx) return obj;
            let beneficios = obj.beneficios || [];
            let beneficioId = null;

            if (valor.indexOf('index:') === 0) {
                const beneficioIndex = Number(valor.replace('index:', ''));
                const beneficio = beneficios[beneficioIndex];
                if (beneficio) {
                    beneficioId = beneficio.id || uuidv4();
                    if (!beneficio.id) {
                        beneficios = beneficios.map((item, index) =>
                            index === beneficioIndex ? { ...item, id: beneficioId } : item
                        );
                    }
                }
            } else if (valor) {
                beneficioId = valor;
            }

            return {
                ...obj,
                beneficios,
                kpis: (obj.kpis || []).map((kpi, j) =>
                    j === kpiIdx ? { ...kpi, beneficioId } : kpi
                ),
            };
        }));
    };

    const cargarEjemploKpi = (tipo) => {
        setNewKpiTipo(tipo);
        if (tipo === 'OKR') {
            setNewKpiNombre('KR: Aumentar la satisfacción del cliente');
            setNewKpiMeta('90%');
            setNewKpiSentido('>=');
            setNewKpiValor('75%');
        } else {
            setNewKpiNombre('Reducir costos operativos');
            setNewKpiMeta('15%');
            setNewKpiSentido('>=');
            setNewKpiValor('10%');
        }
        setNewKpiFecha(fechaHoy());
    };

    const disableKpiInput = selectedObjetivoIndex === null
        || selectedBeneficioIndex === null
        || disabled
        || kpisDelSeleccionado.length >= MAX_KPI_OKR_POR_OBJETIVO;

    const disableBeneficioInput = selectedObjetivoIndex === null || disabled;

    const mostrarValor = (valor) =>
        valor === null || valor === undefined || valor === '' ? '—' : valor;

    const renderKpiFila = (kpi, kpiIndex, objetivoIndex) => {
        const estado = calcularEstadoKpi(kpi, fechaHoy());
        const tendencia = tendenciaKpi(kpi, fechaHoy());
        const beneficiosObjetivo = ((beneficiosList || [])[objetivoIndex] || {}).beneficios || [];
        return (
            <Row key={kpi.id || `${objetivoIndex}-${kpiIndex}`} className="align-items-center py-1 px-1"
                style={{ borderBottom: '1px solid #f0f0f0' }}
                onClick={e => e.stopPropagation()}>
                <Col xs={1}>
                    <Badge variant={kpi.tipo === 'OKR' ? 'info' : 'primary'}>{kpi.tipo}</Badge>
                </Col>
                <Col xs={4} className="small">
                    <div className="fw-semibold">{kpi.nombre}</div>
                    <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                        Base: {mostrarValor(tendencia.base)} · Actual: {mostrarValor(estado.valor)} · Tendencia: {tendencia.label}
                    </div>
                    <Badge variant={estado.variant} className="mt-1">{estado.label}</Badge>
                    {!disabled && (
                        <Form.Control as="select" size="sm" className="mt-1"
                            value={kpi.beneficioId || ''}
                            onChange={e => handleChangeKpiBeneficio(objetivoIndex, kpiIndex, e.target.value)}
                            style={{ fontSize: '0.72rem' }}
                            title="Beneficio asociado">
                            <option value="">Sin beneficio asociado</option>
                            {beneficiosObjetivo.map((beneficio, index) => (
                                <option key={beneficio.id || index}
                                    value={beneficio.id ? String(beneficio.id) : `index:${index}`}>
                                    {beneficio.descripcion}
                                </option>
                            ))}
                        </Form.Control>
                    )}
                </Col>
                <Col xs={3} className="small text-muted">
                    Meta: <span className="fw-semibold">{kpi.meta || '-'}</span>
                </Col>
                <Col xs={3} className="small text-muted">
                    {(kpi.responsables || []).length
                        ? (kpi.responsables || []).map(r => r.nombre).filter(Boolean).join(', ')
                        : 'Sin responsables'}
                </Col>
                <Col xs={1} className="text-end">
                    {!disabled && (
                        <span className="bi bi-x-lg text-danger"
                            style={{ cursor: 'pointer', fontSize: '0.7rem' }}
                            onClick={() => handleDeleteKpi(objetivoIndex, kpiIndex)} />
                    )}
                </Col>
            </Row>
        );
    };

    return (
        <div>
            {!disabled && (
                <div className="p-3 mb-3 rounded" style={{ backgroundColor: '#f8f9fa', border: '1px solid #e9ecef' }}>
                    <Form.Label className="fw-bold small text-uppercase mb-2">
                        <Badge variant="primary" className="me-1">Nivel 1</Badge>
                        Objetivo estratégico
                    </Form.Label>
                    <Row className="g-2 align-items-end">
                        <Col md={8}>
                            <Form.Control size="sm" type="text"
                                placeholder="Ej: Mejorar Eficiencia Operacional"
                                value={newObjetivo}
                                onChange={e => setNewObjetivo(e.target.value)}
                                onKeyPress={e => e.key === 'Enter' && handleAddObjetivo()} />
                        </Col>
                        <Col md={2}>
                            <DuenoDropdown interesados={interesados} value={newDuenoId}
                                onChange={setNewDuenoId} disabled={disabled} />
                        </Col>
                        <Col md={2}>
                            <Button size="sm" className="w-100"
                                disabled={disabled || !newObjetivo.trim()} onClick={handleAddObjetivo}>
                                <i className="bi bi-plus-lg me-1" />Agregar objetivo
                            </Button>
                        </Col>
                    </Row>
                    <Form.Text className="text-muted d-block mt-2" style={{ fontSize: '0.75rem' }}>
                        Al agregarlo se selecciona automáticamente para cargar sus beneficios.
                    </Form.Text>
                </div>
            )}

            <div className="d-flex justify-content-between align-items-end flex-wrap gap-1 mb-2">
                <Form.Label className="fw-bold small text-uppercase mb-0">
                    {disabled ? 'Objetivos, beneficios e indicadores' : 'Estructura: objetivo → beneficio → KPI / OKR'}
                </Form.Label>
                {!disabled && (
                    <small className="text-muted" style={{ fontSize: '0.75rem' }}>
                        Seleccioná un nivel para agregar el siguiente.
                    </small>
                )}
            </div>

            {!disabled && selectedObjetivoIndex === null && (beneficiosList || []).length > 0 && (
                <Alert variant="info" className="py-1 small">
                    <i className="bi bi-hand-index-thumb me-1" />
                    Seleccioná un objetivo para agregar beneficios o un beneficio para agregar su KPI/OKR.
                </Alert>
            )}

            {!(beneficiosList || []).length ? (
                <p className="text-muted fst-italic small">
                    {disabled ? 'No hay objetivos definidos.' : 'Aún no hay objetivos. Creá el primero arriba para empezar.'}
                </p>
            ) : (
                <ListGroup variant="flush">
                    {(beneficiosList || []).map((objetivo, i) => {
                        const isSelected = i === selectedObjetivoIndex;
                        const nombreDueno = getNombreDueno(objetivo.duenoId);
                        const kpisSueltos = kpisSinBeneficio(objetivo);
                        const beneficios = objetivo.beneficios || [];
                        return (
                            <ListGroup.Item key={i} className="px-0 py-3" style={{ borderBottom: '1px solid #dee2e6' }}>
                                <div
                                    className="d-flex justify-content-between align-items-start px-3 py-2 rounded"
                                    style={{
                                        backgroundColor: isSelected ? '#eef6ff' : '#f8f9fa',
                                        border: isSelected ? '1px solid #0d6efd' : '1px solid #e9ecef',
                                        cursor: disabled ? 'default' : 'pointer',
                                        transition: 'background-color 0.15s',
                                    }}
                                    onClick={disabled ? undefined : () => handleSelectObjetivo(i)}
                                    title={disabled ? '' : 'Seleccionar para agregar beneficios'}
                                >
                                    <div className="d-flex flex-column gap-1">
                                        <div className="d-flex align-items-center gap-2">
                                            <Badge variant="primary">Nivel 1</Badge>
                                            <small className="text-uppercase text-muted fw-bold" style={{ fontSize: '0.68rem', letterSpacing: '0.04em' }}>
                                                Objetivo estratégico
                                            </small>
                                        </div>
                                        <strong className={isSelected ? 'text-primary' : 'text-dark'} style={{ fontSize: '1rem' }}>
                                            <i className="bi bi-bullseye me-2" />{objetivo.objetivoEstrategico}
                                        </strong>
                                        {nombreDueno && (
                                            <small className="text-muted ms-4">
                                                <i className="bi bi-person-fill me-1" />
                                                Dueño: <span className="fw-semibold">{nombreDueno}</span>
                                            </small>
                                        )}
                                        <small className="text-muted ms-4">
                                            {beneficios.length} beneficio{beneficios.length !== 1 ? 's' : ''}
                                            {' · '}
                                            {(objetivo.kpis || []).length} indicador{(objetivo.kpis || []).length !== 1 ? 'es' : ''}
                                        </small>
                                    </div>
                                    {!disabled && (
                                        <span className="bi bi-x-lg text-danger small"
                                            style={{ cursor: 'pointer', padding: '2px 4px' }}
                                            onClick={e => { e.stopPropagation(); handleDeleteObjetivo(i); }} />
                                    )}
                                </div>

                                {!disabled && isSelected && (
                                    <div className="ms-3 mt-2 p-3 rounded"
                                        style={{ borderLeft: '4px solid #0d6efd', backgroundColor: '#f8fbff' }}>
                                        <Form.Label className="fw-bold small text-uppercase mb-2">
                                            <Badge variant="primary" className="me-1">Nivel 2</Badge>
                                            Agregar beneficio al objetivo
                                        </Form.Label>
                                        <Row className="g-2 align-items-end">
                                            <Col md={8}>
                                                <Form.Control size="sm" type="text"
                                                    placeholder="Ej: Reducción del 15% de costos"
                                                    value={newBeneficio}
                                                    onChange={e => setNewBeneficio(e.target.value)}
                                                    onKeyPress={e => e.key === 'Enter' && handleAddBeneficio()} />
                                            </Col>
                                            <Col md={2}>
                                                <Form.Control size="sm" type="date"
                                                    value={newDeadline} onChange={e => setNewDeadline(e.target.value)}
                                                    title="Fecha límite para este beneficio" />
                                            </Col>
                                            <Col md={2}>
                                                <Button size="sm" className="w-100"
                                                    disabled={disableBeneficioInput || !newBeneficio.trim()}
                                                    onClick={handleAddBeneficio}>
                                                    <i className="bi bi-plus-lg me-1" />Agregar
                                                </Button>
                                            </Col>
                                        </Row>
                                        <Form.Text className="text-muted d-block mt-2" style={{ fontSize: '0.75rem' }}>
                                            El beneficio queda dentro de «{objetivo.objetivoEstrategico}». Al agregarlo se abre su nivel de KPI/OKR.
                                        </Form.Text>
                                    </div>
                                )}

                                {beneficios.length > 0 && (
                                    <div className="ms-3 mt-3" style={{ borderLeft: '3px solid #cfe2ff', paddingLeft: '12px' }}>
                                        <div className="d-flex align-items-center justify-content-between flex-wrap gap-1 mb-1">
                                            <div className="d-flex align-items-center gap-2">
                                                <Badge variant="info">Nivel 2</Badge>
                                                <span className="fw-bold text-uppercase text-muted" style={{ fontSize: '0.72rem', letterSpacing: '0.04em' }}>
                                                    Beneficios del objetivo
                                                </span>
                                            </div>
                                            {!disabled && (
                                                <small className="text-muted" style={{ fontSize: '0.72rem' }}>
                                                    Clic en un beneficio para agregar KPI/OKR
                                                </small>
                                            )}
                                        </div>
                                        <Row className="fw-bold border-bottom pb-1 mb-1 text-muted" style={{ fontSize: '0.75rem' }}>
                                            <Col xs={6}>BENEFICIO</Col>
                                            <Col xs={4} className="text-center">FECHA LÍMITE</Col>
                                            <Col xs={2} />
                                        </Row>
                                        {beneficios.map((beneficio, j) => {
                                            const kpisBeneficio = kpisDeBeneficio(objetivo, beneficio);
                                            const isBeneficioSelected = isSelected && j === selectedBeneficioIndex;
                                            return (
                                                <React.Fragment key={beneficio.id || j}>
                                                    <Row
                                                        className="align-items-center py-2 px-2 rounded"
                                                        style={{
                                                            borderBottom: '1px solid #f0f0f0',
                                                            backgroundColor: isBeneficioSelected ? '#eaf7ef' : 'transparent',
                                                            cursor: disabled ? 'default' : 'pointer',
                                                        }}
                                                        onClick={disabled ? undefined : (e) => { e.stopPropagation(); handleSelectBeneficio(i, j); }}
                                                        title={disabled ? '' : 'Seleccionar para agregar KPI/OKR'}
                                                    >
                                                        <Col xs={6}>
                                                            <span className={isBeneficioSelected ? 'small fw-semibold text-success' : 'small text-muted'}>
                                                                <i className={`bi ${isBeneficioSelected ? 'bi-check-circle-fill text-success' : 'bi-check2 text-secondary'} me-1`} />
                                                                {beneficio.descripcion}
                                                            </span>
                                                            {isBeneficioSelected && (
                                                                <Badge variant="success" className="ms-2">Seleccionado</Badge>
                                                            )}
                                                        </Col>
                                                        <Col xs={4} className="text-center">
                                                            {!disabled ? (
                                                                <Form.Control size="sm" type="date"
                                                                    value={beneficio.deadline || ''}
                                                                    onChange={e => handleDeadlineChange(i, j, e.target.value)}
                                                                    onFocus={() => handleSelectBeneficio(i, j)}
                                                                    style={{ fontSize: '0.75rem', padding: '1px 4px' }} />
                                                            ) : (
                                                                <small style={{ fontFamily: 'monospace', fontSize: '0.75rem', color: '#6c757d' }}>
                                                                    {beneficio.deadline ? moment(beneficio.deadline).format('DD/MM/YYYY') : <span className="fst-italic">Sin fecha</span>}
                                                                </small>
                                                            )}
                                                        </Col>
                                                        <Col xs={2} className="text-end">
                                                            {!disabled && (
                                                                <span className="bi bi-x-lg text-danger"
                                                                    style={{ cursor: 'pointer', fontSize: '0.7rem' }}
                                                                    onClick={e => { e.stopPropagation(); handleDeleteBeneficio(i, j); }} />
                                                            )}
                                                        </Col>
                                                    </Row>

                                                    {!disabled && isBeneficioSelected && (
                                                        <div className="ms-3 mt-2 mb-3 p-3 rounded"
                                                            style={{ borderLeft: '4px solid #198754', backgroundColor: '#f4fbf6' }}
                                                            onClick={e => e.stopPropagation()}>
                                                            <Form.Label className="fw-bold small text-uppercase mb-1">
                                                                <Badge variant="success" className="me-1">Nivel 3</Badge>
                                                                KPI / OKR del beneficio
                                                            </Form.Label>
                                                            <div className="small text-muted mb-2">
                                                                Se guardará dentro de «{beneficio.descripcion}».
                                                            </div>
                                                            <div className="mb-2 d-flex align-items-center gap-2 flex-wrap">
                                                                <ButtonGroup size="sm">
                                                                    <Button variant="outline-secondary" disabled={disableKpiInput}
                                                                        onClick={() => cargarEjemploKpi('KPI')}>
                                                                        <i className="bi bi-lightbulb me-1" />Ejemplo KPI
                                                                    </Button>
                                                                    <Button variant="outline-secondary" disabled={disableKpiInput}
                                                                        onClick={() => cargarEjemploKpi('OKR')}>
                                                                        <i className="bi bi-lightbulb me-1" />Ejemplo OKR
                                                                    </Button>
                                                                </ButtonGroup>
                                                                <Form.Text className="text-muted" style={{ fontSize: '0.75rem' }}>
                                                                    KPI: base, meta, valor actual y tendencia. OKR: resultado clave (KR), meta y valor actual.
                                                                </Form.Text>
                                                            </div>
                                                            <Row className="mb-1 g-2 align-items-end">
                                                                <Col md={2}>
                                                                    <Form.Control as="select" size="sm" disabled={disableKpiInput}
                                                                        value={newKpiTipo} onChange={e => setNewKpiTipo(e.target.value)}
                                                                        title="Tipo de indicador">
                                                                        {TIPOS_KPI_OKR.map((item) => (
                                                                            <option key={item.value} value={item.value}>{item.label}</option>
                                                                        ))}
                                                                    </Form.Control>
                                                                </Col>
                                                                <Col md={4}>
                                                                    <Form.Control size="sm" disabled={disableKpiInput} type="text"
                                                                        placeholder={newKpiTipo === 'OKR' ? "Ej: KR: Aumentar satisfacción del cliente" : "Ej: Reducción de costos operativos"}
                                                                        value={newKpiNombre} onChange={e => setNewKpiNombre(e.target.value)} />
                                                                </Col>
                                                                <Col md={2}>
                                                                    <Form.Control size="sm" disabled={disableKpiInput} type="text"
                                                                        placeholder="Meta (ej: 15%)" value={newKpiMeta}
                                                                        onChange={e => setNewKpiMeta(e.target.value)} title="Meta u objetivo del indicador" />
                                                                </Col>
                                                                <Col md={2}>
                                                                    <Form.Control size="sm" disabled={disableKpiInput} type="text"
                                                                        placeholder="Valor actual" value={newKpiValor}
                                                                        onChange={e => setNewKpiValor(e.target.value)} title="Valor actual del indicador; la primera medición es la base" />
                                                                </Col>
                                                                <Col md={2}>
                                                                    <Form.Control size="sm" disabled={disableKpiInput} type="date"
                                                                        value={newKpiFecha} onChange={e => setNewKpiFecha(e.target.value)}
                                                                        title="Fecha de la medición actual" />
                                                                </Col>
                                                            </Row>
                                                            <Row className="mb-2 g-2 align-items-end">
                                                                <Col md={3}>
                                                                    <Form.Control as="select" size="sm" disabled={disableKpiInput}
                                                                        value={newKpiSentido} onChange={e => setNewKpiSentido(e.target.value)}
                                                                        title="Condición para considerar cumplida la meta">
                                                                        <option value=">=">Se cumple con valor ≥ meta</option>
                                                                        <option value="<=">Se cumple con valor ≤ meta</option>
                                                                    </Form.Control>
                                                                </Col>
                                                                <Col md={4}>
                                                                    <ResponsablesDropdown
                                                                        interesados={interesados}
                                                                        value={newKpiResponsables}
                                                                        onChange={setNewKpiResponsables}
                                                                        disabled={disableKpiInput}
                                                                    />
                                                                </Col>
                                                                <Col md={5} className="d-flex justify-content-end">
                                                                    <Button size="sm" disabled={disableKpiInput || !newKpiNombre.trim()}
                                                                        onClick={handleAddKpi}>
                                                                        <i className="bi bi-plus-lg me-1" />Agregar KPI/OKR
                                                                    </Button>
                                                                </Col>
                                                            </Row>
                                                            <Form.Text className="text-muted d-block" style={{ fontSize: '0.75rem' }}>
                                                                Para que tenga su primera medición, cargá el valor y la fecha. La tendencia se calcula con las mediciones.
                                                            </Form.Text>
                                                            {kpisDelSeleccionado.length >= MAX_KPI_OKR_POR_OBJETIVO && (
                                                                <Alert variant="info" className="py-1 small mt-2 mb-0">
                                                                    Máximo {MAX_KPI_OKR_POR_OBJETIVO} KPI/OKR alcanzado para este objetivo.
                                                                </Alert>
                                                            )}
                                                        </div>
                                                    )}

                                                    {kpisBeneficio.length > 0 && (
                                                        <div className="ms-3 mb-2" style={{ borderLeft: '2px solid #cfe2ff', paddingLeft: '10px' }}>
                                                            <div className="d-flex align-items-center gap-2 mb-1">
                                                                <Badge variant="success">Nivel 3</Badge>
                                                                <span className="fw-bold text-uppercase text-muted" style={{ fontSize: '0.7rem', letterSpacing: '0.04em' }}>
                                                                    KPI / OKR de este beneficio
                                                                </span>
                                                            </div>
                                                            {kpisBeneficio.map((kpi) => {
                                                                const k = (objetivo.kpis || []).indexOf(kpi);
                                                                return renderKpiFila(kpi, k, i);
                                                            })}
                                                        </div>
                                                    )}
                                                </React.Fragment>
                                            );
                                        })}
                                    </div>
                                )}

                                {kpisSueltos.length > 0 && (
                                    <div className="ms-4 mt-3" style={{ borderLeft: '3px solid #cfe2ff', paddingLeft: '12px' }}>
                                        <div className="d-flex align-items-center gap-2 mb-1">
                                            <Badge variant="secondary">Nivel 3</Badge>
                                            <span className="fw-bold text-uppercase text-muted" style={{ fontSize: '0.72rem', letterSpacing: '0.04em' }}>
                                                KPI / OKR sin beneficio asociado ({kpisSueltos.length}/{MAX_KPI_OKR_POR_OBJETIVO})
                                            </span>
                                        </div>
                                        {kpisSueltos.map((kpi) => {
                                            const k = (objetivo.kpis || []).indexOf(kpi);
                                            return renderKpiFila(kpi, k, i);
                                        })}
                                    </div>
                                )}
                            </ListGroup.Item>
                        );
                    })}
                </ListGroup>
            )}
        </div>
    );
};

export default InputBeneficiosPlan;
