import React, { useCallback, useState } from 'react';
import { Button, Card, Form, Modal } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { buildNovaHoyDump } from '../informeAvance/novaInformeDump';
import { postGenerarIa } from '../../api';

const AVATAR_URL_DEFAULT = `${process.env.PUBLIC_URL || ''}/img/goru-avatar.png`;

function GoruQueHacemosHoyPanel(props) {
    const {
        proyectoId,
        usuario,
        projectDetail,
        resumenEjecucion,
        resumenDesempeno,
        estadisticas,
        logs,
        riesgosList,
        listaSolicitudes,
        listaEncuestas,
        alcanceEntregables,
        tiempoFechasCriticas,
        costoEntregable,
        calidadMetricas,
        todo,
        totalesAprobados,
        presupuesto,
        ganttSummary,
        leccionesAprendidas,
        compact = false,
        popupNombre,
        avatarUrl,
    } = props;

    const [avatarError, setAvatarError] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [generando, setGenerando] = useState(false);
    const [respuesta, setRespuesta] = useState('');

    const nombreAsistente = (popupNombre || '').trim() || 'Goru IA';
    const avatarSrc = avatarUrl || AVATAR_URL_DEFAULT;

    const handleGenerar = useCallback(async () => {
        const dumpProps = {
            proyectoId,
            usuario,
            projectDetail,
            resumenEjecucion,
            resumenDesempeno,
            estadisticas,
            logs,
            riesgosList,
            listaSolicitudes,
            listaEncuestas,
            alcanceEntregables,
            tiempoFechasCriticas,
            costoEntregable,
            calidadMetricas,
            todo,
            totalesAprobados,
            presupuesto,
            ganttSummary,
            leccionesAprendidas,
        };
        setGenerando(true);
        try {
            const response = await postGenerarIa('hoy', buildNovaHoyDump(dumpProps));
            const texto = response.data && response.data.texto ? response.data.texto : '';
            if (!texto) {
                toast.warn('El asistente no devolvió una respuesta. Intente nuevamente.');
                return;
            }
            setRespuesta(texto);
            setShowModal(true);
        } catch (error) {
            const mensaje = error.response && error.response.data && error.response.data.message
                ? error.response.data.message
                : 'No se pudo generar la respuesta de IA. Intente nuevamente.';
            toast.error(mensaje);
        } finally {
            setGenerando(false);
        }
    }, [
        proyectoId, usuario, projectDetail, resumenEjecucion, resumenDesempeno, estadisticas,
        logs, riesgosList, listaSolicitudes, listaEncuestas, alcanceEntregables,
        tiempoFechasCriticas, costoEntregable, calidadMetricas, todo, totalesAprobados,
        presupuesto, ganttSummary, leccionesAprendidas,
    ]);

    const copiarRespuesta = useCallback(async () => {
        try {
            await navigator.clipboard.writeText(respuesta);
            toast.success('Respuesta copiada al portapapeles.');
        } catch {
            toast.warn('No se pudo copiar al portapapeles.');
        }
    }, [respuesta]);

    return (
        <>
            <Card
                className={`border-primary border-opacity-25 shadow-sm ${compact ? '' : 'mb-4'}`}
                style={{ background: 'linear-gradient(135deg, #f8fbff 0%, #fff 100%)' }}
            >
                <Card.Body className={compact ? 'py-3' : 'py-4'}>
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                        <div className="d-flex align-items-center gap-2">
                            {avatarError ? (
                                <span className="fs-3" role="img" aria-hidden>
                                    🤖
                                </span>
                            ) : (
                                <img
                                    src={avatarSrc}
                                    alt=""
                                    width={36}
                                    height={36}
                                    style={{ objectFit: 'cover', borderRadius: '50%' }}
                                    onError={() => setAvatarError(true)}
                                />
                            )}
                            <div>
                                <strong className="d-block text-primary">Goru — ¿Qué hacemos hoy? — {nombreAsistente}</strong>
                                <small className="text-muted">
                                    Prioridades del día generadas con IA; no guarda informe.
                                </small>
                            </div>
                        </div>
                        <Button
                            variant="primary"
                            type="button"
                            className="px-4"
                            disabled={generando}
                            onClick={handleGenerar}
                        >
                            {generando ? 'Generando…' : 'Generar con IA'}
                        </Button>
                    </div>
                </Card.Body>
            </Card>

            <Modal show={showModal} onHide={() => setShowModal(false)} size="lg" centered>
                <Modal.Header closeButton>
                    <Modal.Title>Goru — ¿Qué hacemos hoy? — {nombreAsistente}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form.Control
                        as="textarea"
                        rows={12}
                        readOnly
                        value={respuesta}
                    />
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="outline-primary" type="button" onClick={copiarRespuesta}>
                        Copiar respuesta
                    </Button>
                    <Button variant="secondary" type="button" onClick={() => setShowModal(false)}>
                        Cerrar
                    </Button>
                </Modal.Footer>
            </Modal>
        </>
    );
}

export default GoruQueHacemosHoyPanel;
