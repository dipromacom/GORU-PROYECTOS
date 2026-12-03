import React, { useEffect } from 'react';
import { connect } from 'react-redux';
import { Dropdown, Badge } from 'react-bootstrap';
import moment from 'moment';
import './NotificacionesBell.css';
import { useHistory } from 'react-router-dom';
import { actions as notificacionesActions, selectors as notificacionesSelectors } from '../../reducers/notificaciones';

const NotificacionesBell = ({
    dispatch,
    notificaciones,
    noLeidas,
    notificacionesLoading,
}) => {
    const history = useHistory();

    useEffect(() => {
        dispatch(notificacionesActions.getNotificaciones(true));
        const intervalo = setInterval(() => {
            dispatch(notificacionesActions.getNotificaciones(true));
        }, 30000);

        const actualizarAlEnfocar = () => {
            if (document.visibilityState === 'visible') {
                dispatch(notificacionesActions.getNotificaciones(true));
            }
        };
        window.addEventListener('focus', actualizarAlEnfocar);
        document.addEventListener('visibilitychange', actualizarAlEnfocar);

        return () => {
            clearInterval(intervalo);
            window.removeEventListener('focus', actualizarAlEnfocar);
            document.removeEventListener('visibilitychange', actualizarAlEnfocar);
        };
    }, [dispatch]);

    const abrirNotificacion = (notificacion) => {
        if (!notificacion.leida) {
            dispatch(notificacionesActions.marcarNotificacionLeida(notificacion.id));
        }
        if (notificacion.proyecto_id) {
            history.push(`/projects/${notificacion.proyecto_id}`);
        }
    };

    return (
        <Dropdown alignRight className="float-left top-menu-item">
            <Dropdown.Toggle
                variant="link"
                id="notificaciones-bell"
                className="p-0 border-0 bg-transparent"
                style={{ textDecoration: 'none' }}
                title="Notificaciones"
            >
                <span style={{ position: 'relative', display: 'inline-block' }}>
                    <img src="/icons/Notificaciones.svg" alt="Notificaciones" />
                    {noLeidas > 0 && (
                        <Badge
                            pill
                            variant="danger"
                            style={{ position: 'absolute', top: -6, right: -8, fontSize: '0.6rem' }}
                        >
                            {noLeidas > 99 ? '99+' : noLeidas}
                        </Badge>
                    )}
                </span>
            </Dropdown.Toggle>

            <Dropdown.Menu style={{ minWidth: 360, maxHeight: 420, overflowY: 'auto' }}>
                <Dropdown.Header className="d-flex justify-content-between align-items-center">
                    <span className="fw-bold">Notificaciones</span>
                    {noLeidas > 0 && (
                        <button
                            type="button"
                            className="btn btn-link btn-sm p-0"
                            onClick={() => dispatch(notificacionesActions.marcarTodasNotificacionesLeidas())}
                        >
                            Marcar todas como leídas
                        </button>
                    )}
                </Dropdown.Header>

                {notificacionesLoading && notificaciones.length === 0 && (
                    <Dropdown.ItemText className="text-muted">Cargando notificaciones…</Dropdown.ItemText>
                )}

                {!notificacionesLoading && notificaciones.length === 0 && (
                    <Dropdown.ItemText className="text-muted">No tenés notificaciones nuevas.</Dropdown.ItemText>
                )}

                {notificaciones.map((notificacion) => (
                    <Dropdown.Item
                        key={notificacion.id}
                        onClick={() => abrirNotificacion(notificacion)}
                        className={notificacion.leida ? '' : 'bg-light'}
                    >
                        <div className="d-flex justify-content-between align-items-center">
                            <span className={notificacion.leida ? 'text-muted' : 'fw-bold'}>
                                {notificacion.titulo}
                            </span>
                            {!notificacion.leida && <Badge variant="primary">Nueva</Badge>}
                        </div>
                        <div className="small text-muted">{notificacion.mensaje}</div>
                        <div className="small text-muted">
                            {notificacion.proyecto_nombre} · {moment(notificacion.creado_en).format('DD/MM/YYYY HH:mm')}
                        </div>
                    </Dropdown.Item>
                ))}
            </Dropdown.Menu>
        </Dropdown>
    );
};

const mapStateToProps = (state) => ({
    notificaciones: notificacionesSelectors.getNotificaciones(state),
    noLeidas: notificacionesSelectors.getNoLeidas(state),
    notificacionesLoading: notificacionesSelectors.getNotificacionesLoading(state),
});

export default connect(mapStateToProps)(NotificacionesBell);
