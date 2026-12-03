export const types = {
    GET_NOTIFICACIONES_REQUEST: "notificaciones/GET_NOTIFICACIONES_REQUEST",
    GET_NOTIFICACIONES_SUCCESS: "notificaciones/GET_NOTIFICACIONES_SUCCESS",
    GET_NOTIFICACIONES_ERROR: "notificaciones/GET_NOTIFICACIONES_ERROR",

    GET_NO_LEIDAS_REQUEST: "notificaciones/GET_NO_LEIDAS_REQUEST",
    GET_NO_LEIDAS_SUCCESS: "notificaciones/GET_NO_LEIDAS_SUCCESS",
    GET_NO_LEIDAS_ERROR: "notificaciones/GET_NO_LEIDAS_ERROR",

    MARCAR_LEIDA_REQUEST: "notificaciones/MARCAR_LEIDA_REQUEST",
    MARCAR_LEIDA_SUCCESS: "notificaciones/MARCAR_LEIDA_SUCCESS",
    MARCAR_LEIDA_ERROR: "notificaciones/MARCAR_LEIDA_ERROR",

    MARCAR_TODAS_REQUEST: "notificaciones/MARCAR_TODAS_REQUEST",
    MARCAR_TODAS_SUCCESS: "notificaciones/MARCAR_TODAS_SUCCESS",
    MARCAR_TODAS_ERROR: "notificaciones/MARCAR_TODAS_ERROR",

    GET_CONFIG_REQUEST: "notificaciones/GET_CONFIG_REQUEST",
    GET_CONFIG_SUCCESS: "notificaciones/GET_CONFIG_SUCCESS",
    GET_CONFIG_ERROR: "notificaciones/GET_CONFIG_ERROR",

    GUARDAR_CONFIG_REQUEST: "notificaciones/GUARDAR_CONFIG_REQUEST",
    GUARDAR_CONFIG_SUCCESS: "notificaciones/GUARDAR_CONFIG_SUCCESS",
    GUARDAR_CONFIG_ERROR: "notificaciones/GUARDAR_CONFIG_ERROR",

    GET_CANDIDATOS_REQUEST: "notificaciones/GET_CANDIDATOS_REQUEST",
    GET_CANDIDATOS_SUCCESS: "notificaciones/GET_CANDIDATOS_SUCCESS",
    GET_CANDIDATOS_ERROR: "notificaciones/GET_CANDIDATOS_ERROR",

    PROCESAR_REQUEST: "notificaciones/PROCESAR_REQUEST",
    PROCESAR_SUCCESS: "notificaciones/PROCESAR_SUCCESS",
    PROCESAR_ERROR: "notificaciones/PROCESAR_ERROR",

    CLEAR_STATE: "notificaciones/CLEAR_STATE",
};

export const actions = {
    getNotificaciones: (background = false) => ({ type: types.GET_NOTIFICACIONES_REQUEST, background }),
    getNoLeidas: (background = false) => ({ type: types.GET_NO_LEIDAS_REQUEST, background }),
    marcarNotificacionLeida: (id) => ({ type: types.MARCAR_LEIDA_REQUEST, id }),
    marcarTodasNotificacionesLeidas: () => ({ type: types.MARCAR_TODAS_REQUEST }),
    getConfigNotificaciones: (proyectoId) => ({ type: types.GET_CONFIG_REQUEST, proyectoId }),
    guardarConfigNotificaciones: (proyectoId, payload, onSuccess) => ({ type: types.GUARDAR_CONFIG_REQUEST, proyectoId, payload, onSuccess }),
    getCandidatosNotificaciones: (proyectoId) => ({ type: types.GET_CANDIDATOS_REQUEST, proyectoId }),
    procesarNotificaciones: (onSuccess) => ({ type: types.PROCESAR_REQUEST, onSuccess }),
    clearState: () => ({ type: types.CLEAR_STATE }),
};

const defaultState = {
    notificaciones: [],
    noLeidas: 0,
    config: null,
    candidatos: [],
    isLoading: false,
    notificacionesLoading: false,
    error: null,
};

export const selectors = {
    getNotificaciones: ({ notificaciones }) => notificaciones.notificaciones,
    getNoLeidas: ({ notificaciones }) => notificaciones.noLeidas,
    getConfig: ({ notificaciones }) => notificaciones.config,
    getCandidatos: ({ notificaciones }) => notificaciones.candidatos,
    getIsLoading: ({ notificaciones }) => notificaciones.isLoading,
    getNotificacionesLoading: ({ notificaciones }) => notificaciones.notificacionesLoading,
    getError: ({ notificaciones }) => notificaciones.error,
};

const notificacionesReducer = (state = defaultState, action = {}) => {
    switch (action.type) {
        case types.GET_NOTIFICACIONES_REQUEST:
        case types.GET_NO_LEIDAS_REQUEST:
            // El refresco en segundo plano no debe mostrar spinner ni provocar parpadeo.
            return action.background ? state : { ...state, notificacionesLoading: true, error: null };

        case types.GET_CONFIG_REQUEST:
        case types.GET_CANDIDATOS_REQUEST:
        case types.GUARDAR_CONFIG_REQUEST:
        case types.PROCESAR_REQUEST:
            return { ...state, isLoading: true, error: null };

        case types.MARCAR_LEIDA_REQUEST:
        case types.MARCAR_TODAS_REQUEST:
            return { ...state, error: null };

        case types.GET_NOTIFICACIONES_SUCCESS:
            return {
                ...state,
                notificacionesLoading: false,
                notificaciones: action.payload || [],
                noLeidas: typeof action.noLeidas === 'number' ? action.noLeidas : state.noLeidas,
                error: null,
            };

        case types.GET_NO_LEIDAS_SUCCESS:
            return {
                ...state,
                notificacionesLoading: false,
                noLeidas: typeof action.noLeidas === 'number' ? action.noLeidas : 0,
                error: null,
            };

        case types.MARCAR_LEIDA_SUCCESS:
            return {
                ...state,
                notificaciones: state.notificaciones.map((notificacion) =>
                    String(notificacion.id) === String(action.id)
                        ? { ...notificacion, leida: true }
                        : notificacion
                ),
                noLeidas: Math.max(0, state.noLeidas - 1),
            };

        case types.MARCAR_TODAS_SUCCESS:
            return {
                ...state,
                notificaciones: state.notificaciones.map((notificacion) => ({ ...notificacion, leida: true })),
                noLeidas: 0,
            };

        case types.GET_CONFIG_SUCCESS:
        case types.GUARDAR_CONFIG_SUCCESS:
            return { ...state, isLoading: false, config: action.payload || null, error: null };

        case types.GET_CANDIDATOS_SUCCESS:
            return { ...state, isLoading: false, candidatos: action.payload || [], error: null };

        case types.PROCESAR_SUCCESS:
            return { ...state, isLoading: false, error: null };

        case types.GET_NOTIFICACIONES_ERROR:
        case types.GET_NO_LEIDAS_ERROR:
            return { ...state, notificacionesLoading: false, error: action.error };

        case types.MARCAR_LEIDA_ERROR:
        case types.MARCAR_TODAS_ERROR:
        case types.GET_CONFIG_ERROR:
        case types.GUARDAR_CONFIG_ERROR:
        case types.GET_CANDIDATOS_ERROR:
        case types.PROCESAR_ERROR:
            return { ...state, isLoading: false, error: action.error };

        case types.CLEAR_STATE:
            return { ...defaultState };

        default:
            return state;
    }
};

export default notificacionesReducer;
