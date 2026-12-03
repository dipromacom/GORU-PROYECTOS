import { call, put, takeEvery, takeLatest } from "redux-saga/effects";
import { types } from "../reducers/notificaciones";
import * as Api from "../api";
import { toast } from "react-toastify";

const getBody = (response) => {
    const data = response && response.data;
    return (data && data.data) ? data.data : (data || {});
};

function* getNotificacionesSaga() {
    try {
        const response = yield call(Api.getNotificaciones);
        const body = getBody(response);
        yield put({
            type: types.GET_NOTIFICACIONES_SUCCESS,
            payload: body.notificaciones || [],
            noLeidas: body.noLeidas,
        });
    } catch (error) {
        yield put({ type: types.GET_NOTIFICACIONES_ERROR, error: error.message });
    }
}

function* getNoLeidasSaga() {
    try {
        const response = yield call(Api.getNotificacionesNoLeidas);
        const body = getBody(response);
        yield put({
            type: types.GET_NO_LEIDAS_SUCCESS,
            noLeidas: typeof body.count === 'number' ? body.count : 0,
        });
    } catch (error) {
        yield put({ type: types.GET_NO_LEIDAS_ERROR, error: error.message });
    }
}

function* marcarLeidaSaga(action) {
    try {
        yield call(Api.marcarNotificacionLeida, action.id);
        yield put({ type: types.MARCAR_LEIDA_SUCCESS, id: action.id });
    } catch (error) {
        yield put({ type: types.MARCAR_LEIDA_ERROR, error: error.message });
    }
}

function* marcarTodasSaga() {
    try {
        yield call(Api.marcarTodasNotificacionesLeidas);
        yield put({ type: types.MARCAR_TODAS_SUCCESS });
        yield put({ type: types.GET_NOTIFICACIONES_REQUEST, background: true });
    } catch (error) {
        yield put({ type: types.MARCAR_TODAS_ERROR, error: error.message });
    }
}

function* getConfigSaga(action) {
    try {
        const response = yield call(Api.getConfigNotificaciones, action.proyectoId);
        const body = getBody(response);
        yield put({ type: types.GET_CONFIG_SUCCESS, payload: body.config || null });
    } catch (error) {
        yield put({ type: types.GET_CONFIG_ERROR, error: error.message });
    }
}

function* guardarConfigSaga(action) {
    try {
        const response = yield call(Api.guardarConfigNotificaciones, action.proyectoId, action.payload);
        const body = getBody(response);
        yield put({ type: types.GUARDAR_CONFIG_SUCCESS, payload: body.config || null });
        toast.success("Configuración de notificaciones guardada correctamente.");
        if (action.onSuccess) {
            action.onSuccess(body.config || null);
        }
    } catch (error) {
        const errorMsg = (error.response && error.response.data && error.response.data.message) ||
            error.message || "Error al guardar la configuración de notificaciones";
        toast.error(errorMsg);
        yield put({ type: types.GUARDAR_CONFIG_ERROR, error: errorMsg });
    }
}

function* getCandidatosSaga(action) {
    try {
        const response = yield call(Api.getCandidatosNotificaciones, action.proyectoId);
        const body = getBody(response);
        yield put({ type: types.GET_CANDIDATOS_SUCCESS, payload: body.destinatarios || [] });
    } catch (error) {
        yield put({ type: types.GET_CANDIDATOS_ERROR, error: error.message });
    }
}

function* procesarSaga(action) {
    try {
        const response = yield call(Api.procesarNotificaciones);
        const body = getBody(response);
        yield put({ type: types.PROCESAR_SUCCESS });
        toast.success(`Notificaciones procesadas: ${typeof body.procesados === 'number' ? body.procesados : 0}.`);
        if (action.onSuccess) {
            action.onSuccess(body);
        }
    } catch (error) {
        const errorMsg = (error.response && error.response.data && error.response.data.message) ||
            error.message || "Error al procesar las notificaciones";
        toast.error(errorMsg);
        yield put({ type: types.PROCESAR_ERROR, error: errorMsg });
    }
}

const notificacionesSagas = [
    takeLatest(types.GET_NOTIFICACIONES_REQUEST, getNotificacionesSaga),
    takeLatest(types.GET_NO_LEIDAS_REQUEST, getNoLeidasSaga),
    takeEvery(types.MARCAR_LEIDA_REQUEST, marcarLeidaSaga),
    takeEvery(types.MARCAR_TODAS_REQUEST, marcarTodasSaga),
    takeLatest(types.GET_CONFIG_REQUEST, getConfigSaga),
    takeLatest(types.GUARDAR_CONFIG_REQUEST, guardarConfigSaga),
    takeLatest(types.GET_CANDIDATOS_REQUEST, getCandidatosSaga),
    takeLatest(types.PROCESAR_REQUEST, procesarSaga),
];

export default notificacionesSagas;
