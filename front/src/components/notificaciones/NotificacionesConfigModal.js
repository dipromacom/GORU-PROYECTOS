import React, { useState, useEffect } from 'react';
import { Alert, Button, Form, Modal, Spinner } from 'react-bootstrap';
import { useDispatch, useSelector } from 'react-redux';
import moment from 'moment';
import { actions, selectors } from '../../reducers/notificaciones';

const FRECUENCIAS = [6, 12, 24, 48];

const NotificacionesConfigModal = ({ show, onHide, proyectoId }) => {
    const dispatch = useDispatch();
    const config = useSelector(selectors.getConfig);
    const candidatos = useSelector(selectors.getCandidatos);
    const isLoading = useSelector(selectors.getIsLoading);

    const [activa, setActiva] = useState(true);
    const [frecuencia, setFrecuencia] = useState(24);
    const [horaEnvio, setHoraEnvio] = useState('08:00');
    const [destinatariosIds, setDestinatariosIds] = useState([]);
    const [formError, setFormError] = useState('');

    useEffect(() => {
        if (show && proyectoId) {
            dispatch(actions.getConfigNotificaciones(proyectoId));
            dispatch(actions.getCandidatosNotificaciones(proyectoId));
            setFormError('');
        }
    }, [show, proyectoId, dispatch]);

    useEffect(() => {
        if (!show || !config) return;

        setActiva(config.activa !== false);
        const frecuenciaGuardada = Number(config.frecuencia_horas);
        setFrecuencia(FRECUENCIAS.includes(frecuenciaGuardada) ? frecuenciaGuardada : 24);
        setHoraEnvio(config.hora_envio || '08:00');

        const ids = Array.isArray(config.destinatarios)
            ? config.destinatarios
                .map((destinatario) => {
                    if (!destinatario) return '';
                    if (typeof destinatario !== 'object') return String(destinatario);
                    return destinatario.id ? String(destinatario.id) : (destinatario.email || '');
                })
                .filter((id) => id && id !== 'null' && id !== 'undefined')
            : [];
        setDestinatariosIds(ids);
    }, [show, config]);

    const handleDestinatariosChange = (event) => {
        const opciones = Array.from(event.target.selectedOptions || []);
        setDestinatariosIds(opciones.map((opcion) => opcion.value));
    };

    const handleSubmit = (event) => {
        event.preventDefault();
        setFormError('');

        const destinatarios = destinatariosIds.map((id) => {
            const candidato = candidatos.find((item) => String(item.id) === id);
            if (candidato) {
                return {
                    id: candidato.id,
                    nombre: candidato.nombre,
                    email: candidato.email,
                    origen: candidato.origen,
                };
            }
            return { id: null, nombre: id, email: id, origen: 'manual' };
        });

        if (activa && destinatarios.length === 0) {
            setFormError('Debe seleccionar al menos un destinatario para enviar las notificaciones.');
            return;
        }

        const payload = {
            activa,
            frecuencia_horas: Number(frecuencia),
            hora_envio: horaEnvio,
            destinatarios,
        };

        dispatch(actions.guardarConfigNotificaciones(proyectoId, payload, () => onHide()));
    };

    const ultimoEnvio = config && config.ultimo_envio && moment(config.ultimo_envio).isValid()
        ? moment(config.ultimo_envio).format('DD/MM/YYYY HH:mm')
        : null;

    return (
        <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
            <Modal.Header closeButton>
                <Modal.Title className="d-flex align-items-center">
                    <i className="bi bi-bell text-primary mr-2"></i>
                    Configurar notificaciones
                </Modal.Title>
            </Modal.Header>
            <Form onSubmit={handleSubmit}>
                <Modal.Body className="bg-light">
                    {formError && <Alert variant="danger">{formError}</Alert>}

                    {isLoading && !config ? (
                        <div className="text-center py-4">
                            <Spinner animation="border" variant="primary" />
                            <span className="ml-2">Cargando configuración...</span>
                        </div>
                    ) : (
                        <>
                            <Form.Group className="mb-3">
                                <Form.Check
                                    type="checkbox"
                                    id="notificaciones-activa"
                                    label="Activa"
                                    checked={activa}
                                    onChange={(event) => setActiva(event.target.checked)}
                                />
                                <Form.Text className="text-muted">
                                    Permite enviar resúmenes de novedades del proyecto a los destinatarios seleccionados.
                                </Form.Text>
                            </Form.Group>

                            <Form.Row>
                                <Form.Group as="div" className="mb-3 col-md-6">
                                    <Form.Label className="fw-bold">Frecuencia</Form.Label>
                                    <Form.Control
                                        as="select"
                                        value={frecuencia}
                                        onChange={(event) => setFrecuencia(Number(event.target.value))}
                                    >
                                        {FRECUENCIAS.map((horas) => (
                                            <option key={horas} value={horas}>Cada {horas} horas</option>
                                        ))}
                                    </Form.Control>
                                </Form.Group>

                                <Form.Group as="div" className="mb-3 col-md-6">
                                    <Form.Label className="fw-bold">Horario de envío</Form.Label>
                                    <Form.Control
                                        type="time"
                                        value={horaEnvio}
                                        onChange={(event) => setHoraEnvio(event.target.value)}
                                    />
                                </Form.Group>
                            </Form.Row>

                            <Form.Group className="mb-3">
                                <Form.Label className="fw-bold">Destinatarios</Form.Label>
                                <Form.Control
                                    as="select"
                                    multiple
                                    size={Math.min(Math.max(candidatos.length, 4), 8)}
                                    value={destinatariosIds}
                                    onChange={handleDestinatariosChange}
                                    disabled={isLoading}
                                >
                                    {candidatos.map((candidato, indice) => (
                                        <option
                                            key={candidato.id || `${candidato.email || ''}-${indice}`}
                                            value={candidato.id ? String(candidato.id) : candidato.email}
                                        >
                                            {`${candidato.nombre || ''} — ${candidato.email || ''}`}
                                        </option>
                                    ))}
                                </Form.Control>
                                <Form.Text className="text-muted">
                                    Mantenga presionada la tecla Ctrl (Cmd en Mac) para seleccionar varios destinatarios.
                                </Form.Text>
                                {candidatos.length === 0 && !isLoading && (
                                    <div className="small text-muted mt-1">
                                        No hay destinatarios disponibles en este proyecto.
                                    </div>
                                )}
                            </Form.Group>

                            <Alert variant="light" className="py-2 small mb-2">
                                <i className="bi bi-info-circle mr-2"></i>
                                La campana se actualiza cada 30 segundos. El proceso de envío se ejecuta cada 5 minutos y respeta la frecuencia y el horario configurados.
                            </Alert>

                            {ultimoEnvio && (
                                <Alert variant="info" className="py-2">
                                    <i className="bi bi-clock-history mr-2"></i>
                                    Último envío: {ultimoEnvio}
                                </Alert>
                            )}
                        </>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={onHide} disabled={isLoading}>
                        Cancelar
                    </Button>
                    <Button variant="primary" type="submit" disabled={isLoading}>
                        {isLoading ? <Spinner animation="border" size="sm" /> : <i className="bi bi-save mr-1"></i>}
                        Guardar
                    </Button>
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default NotificacionesConfigModal;
