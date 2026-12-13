import { Card, Form, Modal, Button, Badge } from 'react-bootstrap';
import './TodoItem.css';
import { CriticalBadgeFromText } from '../badge/Badge';
import { TIPOS_TODO, getTipoTodoLabel, getTipoTodoVariant, getTipoTodoTextClass } from '../../libs/tipoTodo';
import { useState, useEffect } from 'react';
import moment from 'moment';
import RegistrarTiempoModal from '../timesheet/RegistrarTiempoModal';

const TodoItem = ({
    id, title, description, prioridad, interesado, label, done,
    onComplete, dueDate, duedate, onDelete, enableCheck, interesadoId,
    close, cerrado, proyectoId, usuarioId, nombreUsuario
    , closeDate: taskCloseDate
    , observacion: taskObservacion
    , horas_estimadas: horasEstimadasGuardadas
    , horasEstimadas: horasEstimadasLegacy
    , onUpdateHorasEstimadas
    , tipo
    , onUpdateTipo
}) => {
    const [doneItem, setDoneItem] = useState(done);
      const [showModal, setShowModal] = useState(false);
    const [closeDate, setCloseDate] = useState("");
    const [observacion, setObservacion] = useState("");
    const [showTimeModal, setShowTimeModal] = useState(false);
    const horasGuardadas = horasEstimadasGuardadas !== undefined ? horasEstimadasGuardadas : horasEstimadasLegacy;
    const [horasEstimadas, setHorasEstimadas] = useState(horasGuardadas ?? "");

    useEffect(() => {
        setHorasEstimadas(horasGuardadas ?? "");
    }, [horasGuardadas]);

    const commitHorasEstimadas = () => {
        if (typeof onUpdateHorasEstimadas !== 'function') return;
        const raw = horasEstimadas;
        const value = raw === "" || raw === null || isNaN(parseFloat(raw)) ? null : parseFloat(raw);
        const current = horasGuardadas === null || horasGuardadas === undefined || horasGuardadas === ""
            ? null
            : parseFloat(horasGuardadas);
        if (value === current) return;
        onUpdateHorasEstimadas(id, value);
    };

    const handleOpenModal = () => setShowModal(true);
    const handleCloseModal = () => {
        setCloseDate("");
        setObservacion("");
        setShowModal(false);
    };

    const disableActions = cerrado || doneItem;

    const handleConfirmClose = () => {

        const fechaInicio = moment(dueDate || duedate).format("YYYY-MM-DD");

        if (closeDate < fechaInicio) {
            alert("La fecha de cierre no puede ser menor a la fecha de inicio de la tarea.");
            return;
        }
        const closedTask = {
            id,
            close: true,
            closeDate,
            observacion
        };
        console.log("✅ Tarea cerrada:", closedTask);

        setDoneItem(true);
        onComplete(id, closeDate, observacion);
        setObservacion("");
        setShowModal(false);
    };

    const deleteItem = (id) => {
        onDelete(id);
    };

    return (
        <>
            <Card className="todo-item my-3">
                <div className='m-2 p-2'>
                    <div className='d-inline-flex w-100 align-items-center'>

                        {/* Hover solo controla la papelera */}
                        {/*<div className="m-2"
                            onMouseEnter={() => setHover(true)}
                            onMouseLeave={() => setHover(false)}
                            style={{ cursor: "pointer" }}
                        >
                            {enableCheck && (
                                hover ? (
                                    <i
                                        className="bi bi-trash text-danger"
                                        onClick={() => {
                                            const userConfirm = window.confirm("¿Está seguro que quiere eliminar la tarea?");
                                            if (userConfirm) {
                                                deleteItem(id);
                                            }
                                        }}
                                    />
                                ) : (
                                    <i className="bi bi-square text-muted" />
                                )
                            )}
                        </div>*/}

                        {/* Info de la tarea */}
                        <div className='flex-fill px-2'>
                            <div className='title'>{title}</div>
                            <div>{description}</div>
                            <div className='d-inline-flex w-100 lighter'>
                                <div className='flex-fill'>
                                    <i className='bi bi-calendar mr-2'></i>
                                    {moment(dueDate || duedate, 'YYYY-MM-DD').fromNow()}
                                </div>
                                <div className='flex-fill'>
                                    <CriticalBadgeFromText value={prioridad} />
                                </div>
                                <div className='flex-fill'>
                                    <Badge variant={getTipoTodoVariant(tipo)} className={getTipoTodoTextClass(tipo)}>
                                        {getTipoTodoLabel(tipo)}
                                    </Badge>
                                </div>
                                <div className='flex-fill'>
                                    {label &&
                                        <div>
                                            <i className='bi bi-tag mr-2' />{label}
                                        </div>
                                    }
                                </div>
                                <div className='flex-fill'>
                                    {typeof onUpdateHorasEstimadas === 'function' && !disableActions ? (
                                        <div className='d-flex align-items-center'>
                                            <i className='bi bi-hourglass-split mr-2' />
                                            <Form.Control
                                                type="number"
                                                min="0"
                                                step="0.5"
                                                size="sm"
                                                placeholder="Horas est."
                                                title="Horas estimadas"
                                                style={{ maxWidth: '100px' }}
                                                value={horasEstimadas}
                                                onChange={(e) => setHorasEstimadas(e.target.value)}
                                                onBlur={commitHorasEstimadas}
                                                onKeyPress={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
                                            />
                                        </div>
                                    ) : (
                                        horasGuardadas !== null && horasGuardadas !== undefined && horasGuardadas !== '' && (
                                            <div>
                                                <i className='bi bi-hourglass-split mr-2' />
                                                {parseFloat(horasGuardadas)} h estimadas
                                            </div>
                                        )
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* 🔹 Botón cerrar tarea */}
                        {proyectoId && (
                            <Button
                                variant="outline-primary"
                                size="sm"
                                className="ml-2"
                                onClick={() => setShowTimeModal(true)}
                            >
                                <i className="bi bi-clock me-1" />Registrar tiempo
                            </Button>
                        )}
                        {!disableActions && (
                            <Button
                                variant={close ? "secondary" : "outline-success"}
                                size="sm"
                                className="ml-2"
                                onClick={!close ? handleOpenModal : undefined}
                                disabled={close} // 🔹 desactivado si viene cerrada
                            >
                                {close ? "Cerrada" : "Cerrar tarea"}
                            </Button>
                        )}

                        {!enableCheck && (
                            <span
                                className="bi bi-x-lg pull-end"
                                onClick={() => deleteItem(id)}
                            ></span>
                        )}
                    </div>

                    {/* Mostrar responsable */}
                    <div className='flex-fill mt-2'>
                        {interesado ? (
                            <div>
                                <strong>Responsable:</strong> {interesado}
                            </div>
                        ) : (
                            <div>
                                <strong>Responsable:</strong> sin responsable designado
                            </div>
                        )}
                        {typeof onUpdateTipo === 'function' && !disableActions ? (
                            <div className='mt-2 d-flex align-items-center'>
                                <strong className='mr-2'>Categoría:</strong>
                                <Form.Control
                                    as="select"
                                    size="sm"
                                    value={tipo || 'GENERAL'}
                                    onChange={(e) => onUpdateTipo(id, e.target.value)}
                                    title="Categoría de la tarea"
                                    style={{ maxWidth: '180px' }}
                                >
                                    {TIPOS_TODO.map((item) => (
                                        <option key={item.value} value={item.value}>{item.label}</option>
                                    ))}
                                </Form.Control>
                            </div>
                        ) : null}
                        {taskCloseDate && (
                            <div className='flex-fill mt-2'>
                                <div>
                                    <strong>Fecha de Cierre:</strong> {moment(taskCloseDate).format('DD/MM/YYYY')}
                                </div>
                                {taskObservacion && (
                                    <div className="mt-1 text-muted" style={{ fontSize: '0.85rem' }}>
                                        <i className="bi bi-chat-quote mr-1"></i>
                                        {taskObservacion}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </Card>

            {/* Modal seleccionar fecha */}
            <Modal show={showModal} onHide={handleCloseModal}>
                <Modal.Header closeButton>
                    <Modal.Title>Cerrar tarea</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form.Group>
                        <Form.Label>Seleccione la fecha de cierre</Form.Label>
                        <Form.Control
                            type="date"
                            value={closeDate}
                            min={dueDate || duedate ? moment(dueDate || duedate).format("YYYY-MM-DD") : undefined}
                            onChange={(e) => setCloseDate(e.target.value)}
                        />
                    </Form.Group>
                    <Form.Group className="mt-3">
                        <Form.Label>Observación al cerrar (opcional)</Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={3}
                            placeholder="Ingrese una observación sobre el cierre de la tarea..."
                            value={observacion}
                            onChange={(e) => setObservacion(e.target.value)}
                        />
                    </Form.Group>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={handleCloseModal}>
                        Cancelar
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleConfirmClose}
                        disabled={!closeDate}
                    >
                        Aceptar
                    </Button>
                </Modal.Footer>
            </Modal>

            {showTimeModal && proyectoId && (
                <RegistrarTiempoModal
                    show={showTimeModal}
                    onClose={() => setShowTimeModal(false)}
                    proyectoId={proyectoId}
                    usuarioId={usuarioId}
                    nombreUsuario={nombreUsuario}
                    onRegistrado={() => setShowTimeModal(false)}
                    taskId={id}
                />
            )}
        </>
    );
};

export default TodoItem;