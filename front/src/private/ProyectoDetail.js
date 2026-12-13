/* eslint-disable jsx-a11y/role-supports-aria-props */
/* eslint-disable no-unused-vars */
/* eslint-disable react-hooks/exhaustive-deps */
import React, { useEffect, useState, useRef, useMemo, useCallback } from "react";
import { connect } from "react-redux";
import LoaderButton from "../components/loaderButton/LoaderButton";
import { Form, Col, Row, InputGroup, Button, DropdownButton, Dropdown, Badge, Modal, Alert } from "react-bootstrap";
import "./ProyectoNew.css"
import { actions as projectActions, selectors } from "../reducers/project";
import { actions as routesActions } from "../reducers/routes";
import { actions as tipoProyectoAction, selectors as tipoProyectoSelector } from "../reducers/tipoProyecto";
import { selectors as batchSelectors } from "../reducers/batch";
import Nav from 'react-bootstrap/Nav';
import Tab from 'react-bootstrap/Tab';
import { onError } from "../libs/errorLib";
import { useParams, useLocation } from 'react-router-dom'
import regexValidator from "../libs/regexValidator";
import moment from "moment";

import InputRiesgosList from "../components/inputList/InputRiesgosList";
import Collapse from "react-bootstrap/Collapse"
import GoogleDocInputCheckerComponent from "../components/custom/GoogleDocInputCheckerComponent";
import { DownloadPdfButton } from "../components/downloadPdfButton/downloadPdfButton";
import { ProyectoPdf } from "./ProyectosReport";
import TodoList from "../components/todoList/TodoList";
import Kanban from "../components/kanban/Kanban";
import { toast } from "react-toastify";
import { actions as kanbanActions } from "../reducers/kanban";

import { AnalisisAmbiental } from '../components/ProyectoDetailAnalisis/AnalisisImpacto'
import { ViewAnalisisAmbiental } from '../components/ProyectoDetailAnalisis/ViewAnalisisAmbiental'
import { selectors as sessionSelectors } from "../reducers/session";
import { selectors as personaSelectors, actions as personaActions } from "../reducers/persona";
import { ViewInteresados } from "../components/ProyectoDetailMatriz/ViewInteresados";
import { CreateInteresados } from "../components/ProyectoDetailMatriz/CreateInteresados";
import SummaryChart from '../components/summaryChart/SummaryChart';

// nuevos componentes para alcance/hitos/costo/calidad
import InputAlcanceList from "../components/inputList/InputAlcanceList";
import InputHitosList from "../components/inputList/InputHitosList";
import InputCostosList from "../components/inputList/InputCostosList";
import InputCalidadList from "../components/inputList/InputCalidadList";
//beneficios solo para programa
import InputBeneficiosList from "../components/inputList/InputBeneficiosList";
//lecciones aprendidas disponibles durante todo el ciclo de vida del proyecto (Punto 14)
import LeccionesAprendidas, { formatLeccionesTexto } from "../components/leccionesAprendidas/LeccionesAprendidas"

//gantt
import GanttChart from "../components/GanttChart/GanttChart";

//pizarra
import Whiteboard from "../components/pizarra/Whiteboard";
import ScrumModule from "../components/scrum/ScrumModule";
import DocsPanel from "../components/scrum/DocsPanel";
import AgileIndicators from "../components/scrum/AgileIndicators";
//Importar el Modal de Configuración
import RoleSettingsModal from "../components/proyectoDetails/RoleSettingsModal";
//sesion action
import { actions as sessionActions } from "../reducers/session";

import { actions as rolProyectoActions } from "../reducers/rolProyecto";

import { getConfigIaPublica } from "../api";

import { actions as surveyActions, selectors as surveySelectors } from "../reducers/encuesta-satisfaccion";
import { actions as logActions, selectors as logSelectors } from "../reducers/projectLog";

import SurveyModal from "../components/surveyForm/SurveyModal";
import SurveyViewModal from "../components/surveyForm/SurveyViewModal";

import ProjectStatusHistory from "../components/log/ProjectStatusHistory";

import { actions as informeActions, selectors as informeSelectors } from "../reducers/informe-avance";
import InformeAvanceModal from "../components/informeAvance/InformeAvanceModal";
import InformeAvanceList from "../components/informeAvance/InformeAvanceList";

import { pdf, PDFDownloadLink } from '@react-pdf/renderer';
import InformeAvancePdf from "../components/informeAvance/InformeAvancePdf";
import { actions as changeActions, selectors as changeSelectors } from "../reducers/controlCambio";
import ChangeControlModal from "../components/controlCambio/ChangeControlModal";
import ChangeControlPdf from "../components/controlCambio/ChangeControlPdf";
import AprobacionesList from "../components/aprobaciones/AprobacionesList";
import SolicitarAprobacionModal from "../components/aprobaciones/SolicitarAprobacionModal";
import { actions as aprobacionActions, selectors as aprobacionSelectors } from "../reducers/aprobaciones";
import ProgramaProyectos, { AgregarProyectoProgramaBoton } from "../components/programaProyectos/ProgramaProyectos";
import AlcanceProgramaConsolidado from "../components/programaProyectos/AlcanceProgramaConsolidado";
import ResumenProgramaAgregado from "../components/proyectoDetails/ResumenProgramaAgregado";
import HorasPersonas from "../components/timesheet/HorasPersonas";
import NotificacionesConfigModal from "../components/notificaciones/NotificacionesConfigModal";

import { actions as programaActions, selectors as programaSelectors } from "../reducers/programa";
import {
    defaultMembershipNavFromPlan,
    isPersonalOnlyPlanUser,
    MEMBERSHIP_DEMO,
    MEMBERSHIP_PROFESIONAL,
} from "../libs/planLicencia";
import { selectors as rolProyectoSelectors } from "../reducers/rolProyecto";
import { proyectoPuede, P as PermProy } from "../libs/proyectoPermiso";
import { TIPOS_TODO } from "../libs/tipoTodo";
import GoruQueHacemosHoyPanel from "../components/goruAssistant/GoruQueHacemosHoyPanel";


function ProyectoDetail({ dispatch, persona, isLoading, usuario, projectDetail, batchFrom, batchLoading, todo, showNotification, tipoProyectoList, analysisData, respuestaAnalisisAmbiental, setInteresado, interesado, debeVerEncuesta, listaEncuestas, estadisticas, encuestaActual, logs, logsLoading, informeAvance, listaInformes, informeLoading, listaSolicitudes, programasLista, membershipNavMode, userProjectPermisos, isLoadingUserRol, resumenAgregadoPrograma, usuariosAsignados, bloqueosPorModulo }) {
    const routeParams = useParams();
    const location = useLocation();
    const [activeKey, setActiveKey] = useState('general');
    // const [interesado, setInteresado] = useState([]);
    const [taskFilter, setTaskFilter] = useState("false");
    const [taskTipoFilter, setTaskTipoFilter] = useState("");
    const [taskInteresadoFilter, setTaskInteresadoFilter] = useState("");
    const [taskPrioridadFilter, setTaskPrioridadFilter] = useState("");
    const esActividad = projectDetail?.modo === "A";
    const esPrograma = projectDetail?.modo === "PR";
    const esProyecto = projectDetail?.modo === "P";
    const mostrarPestanasEstandar = esProyecto || esPrograma; // Muestra todas las pestañas excepto las restringidas para PR
    const ocultarAnalisisAmbientalCalidadPizarra = esActividad || esPrograma;

    const cerrado = projectDetail?.estado === "E";
    const iniciado = projectDetail?.estado === "S";
    const planificado = projectDetail?.estado === "P";
    const ejecutado = projectDetail?.estado === "X";
    const [projectId, setProjectId] = useState(null)

    // Sub pestañas de la sección de resumen (dentro de Datos Generales).
    const [activeTabSummary, setActiveTabSummary] = useState("ejecucion");
    const [activeSubTabEjecucion, setActiveSubTabEjecucion] = useState("ejecucion-general");

    const [editMode, setEditMode] = useState(false);
    const [showSolicitarAprobacionModal, setShowSolicitarAprobacionModal] = useState(false);
    const [aprobacionModuloActual, setAprobacionModuloActual] = useState('CONSTITUCION');
    const [showConfigNotificacionesModal, setShowConfigNotificacionesModal] = useState(false);

    // Punto 15: configuración global de IA (habilitada/deshabilitada + popup configurable).
    const [iaConfig, setIaConfig] = useState({ ia_habilitada: true, popup_nombre: '', popup_url: '' });

    const puede = useCallback(
        (clave) => proyectoPuede(userProjectPermisos, clave),
        [userProjectPermisos]
    );

    useEffect(() => {
        if (isLoadingUserRol) return;
        if (!proyectoPuede(userProjectPermisos, PermProy.PROYECTO_CONFIG_GEST) && editMode) {
            setEditMode(false);
        }
    }, [userProjectPermisos, editMode, isLoadingUserRol]);

    // Combos Seccion Descripcion del proyecto a alto nivel - periodo de tiempo
    const values = [
        { clave: "D", valor: "Día" },
        { clave: "M", valor: "Mes" },
        { clave: "A", valor: "Año" },
    ]

    const numericId = parseInt(routeParams.id, 10);

    // Punto 15: cargar configuración global de IA (solo lectura para cualquier usuario).
    useEffect(() => {
        let activo = true;
        getConfigIaPublica()
            .then((res) => {
                if (activo && res.data && res.data.success && res.data.data) {
                    setIaConfig({
                        ia_habilitada: res.data.data.ia_habilitada !== false,
                        popup_nombre: res.data.data.popup_nombre || '',
                        popup_url: res.data.data.popup_url || '',
                    });
                }
            })
            .catch(() => { /* si falla, se usa el valor por defecto (habilitada) */ });
        return () => { activo = false; };
    }, []);

    // Punto 1 + 15: el asistente solo se muestra en planes pagados y si la IA está habilitada globalmente.
    const mostrarAsistenteIA = iaConfig.ia_habilitada !== false && !isPersonalOnlyPlanUser(usuario);

    // Punto 14: permite abrir una pestaña concreta vía ?tab=.
    // "leccionesAprendidas" ahora vive como sub pestaña dentro de Datos Generales
    // (sección de resumen), por lo que se abre esa sub pestaña.
    const tabDesdeUrl = (search = '') => {
        try {
            return new URLSearchParams(search).get('tab');
        } catch (e) {
            return null;
        }
    };

    useEffect(() => {
        return () => {
            dispatch(surveyActions.clearSurveyState());
            dispatch(programaActions.clearResumenAgregado());
        };
    }, [numericId, dispatch]);


    useEffect(() => {
        if (numericId) {
            dispatch(projectActions.getRespuestaAnalisisAmbientalRequest(numericId))
            // respuestaAnalisisAmbiental[];
            dispatch(logActions.getProjectLogs(numericId));
            dispatch(projectActions.getInteresadoList(numericId));
            dispatch(projectActions.getAnalisisAmbientalRequest(numericId));
            dispatch(rolProyectoActions.getUsuariosProyectoRequest(numericId));
        }
    }, [numericId, dispatch]);


    useEffect(() => {
        if (usuario && usuario.id && numericId) {
            dispatch(rolProyectoActions.getUserProjectRolRequest(usuario.id, numericId));
        }

    }, [numericId, dispatch, usuario]);

    useEffect(() => {
        if (!usuario || !projectDetail) return;
        if (isPersonalOnlyPlanUser(usuario) && projectDetail.modo !== "A") {
            dispatch(routesActions.goTo("membership"));
            return;
        }
        const nav = membershipNavMode ?? defaultMembershipNavFromPlan(usuario);
        if (nav === MEMBERSHIP_DEMO && projectDetail.modo !== "A") {
            dispatch(routesActions.goTo("activities"));
            return;
        }
        if (nav === MEMBERSHIP_PROFESIONAL && projectDetail.modo === "PR") {
            dispatch(routesActions.goTo("projects"));
        }
    }, [usuario, projectDetail, membershipNavMode, dispatch]);

    // console.log({ interesados });


    const TIPO_PROYECTO_AGIL = "1"
    const TIPO_PROYECTO_PREDICTIVO = "2"
    const TIPO_PROYECTO_HIBRIDO = "3"

    const clearConstitutionFields = () => {
        // Booleans
        setPendienteAsignacion(false);
        setAutorizadoFirmasExternas(false);
        setAutoridadControlCambios(false);

        // Enlaces de Google Docs
        setDocumentacionAdjunta("");
        setContrato("");
        setCasoNegocio("");
        setEnunciadoTrabajo("");

        // Campos de texto simples
        setPrograma("");
        setProgramaId(null);
        setJustificacion("");
        setDescripcion("");
        setAnalisisViabilidad("");
        setObjetivoDescripcion("");
        setRecursosRequeridos("");
        setSupuestos("");
        setRestricciones("");
        setTareasFunciones("");
        setIncentivo("");

        // Campos numéricos o validados con regex
        setMaxDesvioPresupuesto("");
        setMaxDesvioTiempo("");

        // Selects / dropdowns relacionados
        setMaxDesviacionPeriodo(""); // asegúrate de usar el mismo nombre exacto del estado
        setPlazoPeriodo("");
        setLeccionesAprendidas("");
        setBeneficios("")

        // Si usas flags para los collapses
        setOpenPrimeraParte(false);
        setOpenSegundaParte(false);
        setOpenQuintaParte(false);
        setOpenSextaParte(false);
    };

    const loadFromDetail = () => {
        setProjectId(projectDetail?.id)
        setNumeroProyecto(projectDetail?.numero ?? "")
        setNombreProyecto(projectDetail?.nombre ?? "")

        setDirectorProyecto("")
        if (projectDetail?.DirectorProyecto?.Persona) {
            const nombreDirectorProyecto = `${projectDetail?.DirectorProyecto?.Persona?.nombre} ${projectDetail?.DirectorProyecto?.Persona?.apellido}`
            setDirectorProyecto(nombreDirectorProyecto);
        }


        setPatrocinadorProyecto("")
        if (projectDetail?.Patrocinador?.Persona) {
            const nombrePatrocinador = `${projectDetail?.Patrocinador?.Persona?.nombre} ${projectDetail?.Patrocinador?.Persona?.apellido}`
            setPatrocinadorProyecto(nombrePatrocinador);
        }
        setDepartamento(projectDetail?.Departamento?.nombre ?? '')
        setInformacionBreve(projectDetail?.informacion ?? '')
        setPendienteAsignacion(!!projectDetail?.pendiente_asignacion)
        setDocumentacionAdjunta(projectDetail?.documentacion_adjunta)
        setContrato(projectDetail?.contrato)
        setCasoNegocio(projectDetail?.caso_negocio)
        setEnunciadoTrabajo(projectDetail?.enunciado)
        setPortafolio(projectDetail?.portafolio ?? null)
        setPrograma(projectDetail?.programa ?? '')
        setProgramaId(projectDetail?.programa_id ?? null);
        setJustificacion(projectDetail?.justificacion ?? '')
        setDescripcion(projectDetail?.descripcion ?? '')
        setAnalisisViabilidad(projectDetail?.analisis_viabilidad ?? '')
        setObjetivoDescripcion(projectDetail?.objetivo_desc ?? '')
        setObjetivoCosto(projectDetail?.objetivo_costo ?? '')
        setObjetivoPlazo(projectDetail?.objetivo_plazo ?? '')
        setObjetivoDesempeno(projectDetail?.objetivo_desempeno ?? '')
        setAlcanceEntregables(projectDetail?.alcance_entregables)
        setTiempoDuracion(projectDetail?.tiempo_duracion)
        setTiempoFechasCriticas(projectDetail?.tiempo_fechas_criticas)
        setCostoEntregable(projectDetail?.costo_entregable)
        setCostoReservaContingencia(projectDetail?.costo_reserva_contingencia)
        setCostoReservaGestion(projectDetail?.costo_reserva_gestion)
        setCostoReservaContingenciaReal(projectDetail?.costo_reserva_contingencia_real)
        setCostoReservaGestionReal(projectDetail?.costo_reserva_gestion_real)
        setCalidadMetricas(projectDetail?.calidad_metricas)
        setRiesgos(projectDetail?.riesgos)
        setRecursosRequeridos(projectDetail?.recursos_requeridos ?? '')
        setSupuestos(projectDetail?.supuestos ?? '')
        setRestricciones(projectDetail?.restricciones ?? '')
        setMaxDesvioPresupuesto(projectDetail?.max_desvio_presupuesto ?? '')
        setMaxDesvioTiempo(projectDetail?.max_desvio_tiempo ?? '')
        setAutorizadoFirmasExternas(!!projectDetail?.dir_autorizado_firmas)
        setTareasFunciones(projectDetail?.dir_tareas_funciones ?? '')
        setTiposInformes(projectDetail?.tipos_informes ?? null)
        setIncentivo(projectDetail?.incentivo ?? '')
        setAutoridadControlCambios(!!projectDetail?.autidad_control_cambios)
        setPlazoPeriodo(projectDetail?.plazo_periodo ?? '')
        setMaxDesviacionPeriodo(projectDetail?.max_desviacion_periodo ?? '')
        setTipoProyecto(projectDetail?.tipo_proyecto ?? '')
        setLeccionesAprendidas(projectDetail?.lecciones_aprendidas)
        setBeneficios(projectDetail?.beneficios)
    }


    useEffect(() => {
        if (routeParams.id) {
            clearConstitutionFields(); // limpia primero
            const tabUrl = tabDesdeUrl(location.search);
            if (tabUrl === 'leccionesAprendidas') {
                setActiveKey('general');
                setActiveTabSummary('lecciones');
            } else {
                setActiveKey(tabUrl || 'general');
            }
            dispatch(projectActions.getProjectDetailRequest(routeParams.id)); // luego pide los nuevos
        }
    }, [routeParams.id, dispatch]);

    useEffect(() => {
        if (projectDetail && projectDetail.id === parseInt(routeParams.id)) {
            loadFromDetail();
        }
    }, [projectDetail, routeParams.id]);

    useEffect(() => {
        dispatch(tipoProyectoAction.getTipoProyecto())
    }, [])

    const [numeroProyecto, setNumeroProyecto] = useState("");
    const [nombreProyecto, setNombreProyecto] = useState("");
    const [directorProyecto, setDirectorProyecto] = useState("");
    const [patrocinadorProyecto, setPatrocinadorProyecto] = useState("");
    const [departamento, setDepartamento] = useState("");
    const [informacionBreve, setInformacionBreve] = useState("");
    const [pendienteAsignacion, setPendienteAsignacion] = useState(true);
    const [documentacionAdjunta, setDocumentacionAdjunta] = useState("");
    const [contrato, setContrato] = useState("");
    const [casoNegocio, setCasoNegocio] = useState("");
    const [enunciadoTrabajo, setEnunciadoTrabajo] = useState('');
    const [portafolio, setPortafolio] = useState("");
    const [programa, setPrograma] = useState("");
    const [programaId, setProgramaId] = useState(null);
    const [justificacion, setJustificacion] = useState("");
    const [descripcion, setDescripcion] = useState("");
    const [analisisViabilidad, setAnalisisViabilidad] = useState("");
    const [objetivoCosto, setObjetivoCosto] = useState("");
    const [objetivoPlazo, setObjetivoPlazo] = useState("");
    const [objetivoDesempeno, setObjetivoDesempeno] = useState("");
    const [objetivoDescripcion, setObjetivoDescripcion] = useState("");
    const [alcanceEntregables, setAlcanceEntregables] = useState([]);
    const [tiempoDuracion, setTiempoDuracion] = useState(0);
    const [tiempoFechasCriticas, setTiempoFechasCriticas] = useState([]);
    const [costoEntregable, setCostoEntregable] = useState([]);
    const [costoReservaContingencia, setCostoReservaContingencia] = useState("");
    const [costoReservaGestion, setCostoReservaGestion] = useState("");
    const [costoReservaContingenciaReal, setCostoReservaContingenciaReal] = useState("");
    const [costoReservaGestionReal, setCostoReservaGestionReal] = useState("");
    const [presupuesto, setPresupuesto] = useState(0) // NUEVO
    const [calidadMetricas, setCalidadMetricas] = useState([]);
    const [riesgos, setRiesgos] = useState([]);
    const [recursosRequeridos, setRecursosRequeridos] = useState("");
    const [supuestos, setSupuestos] = useState("");
    const [restricciones, setRestricciones] = useState("");
    const [maxDesvioPresupuesto, setMaxDesvioPresupuesto] = useState("");
    const [maxDesvioTiempo, setMaxDesvioTiempo] = useState("");
    const [autorizadoFirmasExternas, setAutorizadoFirmasExternas] = useState(false);
    const [tareasFunciones, setTareasFunciones] = useState("");
    const [tiposInformes, setTiposInformes] = useState([]);
    const [incentivo, setIncentivo] = useState("");
    const [autoridadControlCambios, setAutoridadControlCambios] = useState(false)
    const [plazoPeriodo, setPlazoPeriodo] = useState("M")
    const [maxDesviacionPeriodo, setMaxDesviacionPeriodo] = useState("M")
    const [tipoProyecto, setTipoProyecto] = useState("")
    const esProyectoEquipoAgil = esProyecto && tipoProyecto?.toString() === TIPO_PROYECTO_AGIL
    const esProyectoScrum = esProyecto && (
        tipoProyecto?.toString() === TIPO_PROYECTO_AGIL
        || tipoProyecto?.toString() === TIPO_PROYECTO_HIBRIDO
    )
    const esProyectoPredictivo = esProyecto && tipoProyecto?.toString() === TIPO_PROYECTO_PREDICTIVO
    const pestanasNoAptasParaAgil = ['alcance', 'hitos', 'costos', 'calidad', 'riesgos', 'gantt'];
    const mostrarPestanasNoAptasParaAgil = !esProyectoEquipoAgil;
    const mostrarKanban = !esProyectoPredictivo;
    const [leccionesAprendidas, setLeccionesAprendidas] = useState("")
    const [beneficios, setBeneficios] = useState("");

    //Aqui se declaran para manejar los estados de los collapse
    const [openPrimeraParte, setOpenPrimeraParte] = useState(false);
    const [openSegundaParte, setOpenSegundaParte] = useState(false);
    const [openQuintaParte, setOpenQuintaParte] = useState(false);
    const [openSextaParte, setOpenSextaParte] = useState(false);

    // Estado para controlar el modal
    const [showRoleModal, setShowRoleModal] = useState(false);

    const isFirstRender = useRef(true);

    const [showVoluntarySurvey, setShowVoluntarySurvey] = useState(false);

    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [selectedEncuesta, setSelectedEncuesta] = useState(null);
    const [modoEdicion, setModoEdicion] = useState(false);

    const [showInformeModal, setShowInformeModal] = useState(false);
    const [informeEditar, setInformeEditar] = useState(null);

    const handleVerDetalleEncuesta = (encuesta) => {
        setSelectedEncuesta(encuesta);
        setShowDetailsModal(true);
    };

    const [showInvitation, setShowInvitation] = useState(false);
    const surveyCheckedRef = useRef(false);

    const [isLoadingProject, setIsLoadingProject] = useState(true);

    const [showChangeModal, setShowChangeModal] = useState(false);
    const [selectedChange, setSelectedChange] = useState(null);

    const [showAprobacionInforme, setShowAprobacionInforme] = useState(false);
    const [informeToApprove, setInformeToApprove] = useState(null);
    const [showAprobacionCambio, setShowAprobacionCambio] = useState(false);
    const [cambioToApprove, setCambioToApprove] = useState(null);
    const [showAprobacionEncuesta, setShowAprobacionEncuesta] = useState(false);
    const [encuestaToApprove, setEncuestaToApprove] = useState(null);

    useEffect(() => {
        if (numericId) {
            dispatch(changeActions.getSolicitudes(numericId));
        }
    }, [numericId, dispatch]);

    const stats = useMemo(() => ({
        creado: listaSolicitudes.filter(s => s.estado === 'Creado').length,
        revision: listaSolicitudes.filter(s => s.estado === 'En Revisión').length,
        aprobado: listaSolicitudes.filter(s => s.estado === 'Aprobado').length,
        noAprobado: listaSolicitudes.filter(s => s.estado === 'No Aprobado').length,
    }), [listaSolicitudes]);

    useEffect(() => {
        if (planificado) {
            setActiveTabSummary("encuesta");
        } else if (ejecutado || cerrado) {
            setActiveTabSummary("ejecucion");
        }
    }, [planificado, ejecutado, cerrado]);

    useEffect(() => {
        surveyCheckedRef.current = false;
        setShowInvitation(false);
    }, [numericId]);

    useEffect(() => {
        if (cerrado && numericId && !surveyCheckedRef.current) {
            dispatch(surveyActions.checkSurveyStatus(numericId));
            surveyCheckedRef.current = true;
        } else if (!cerrado && surveyCheckedRef.current) {
            surveyCheckedRef.current = false;
        }
    }, [cerrado, numericId, dispatch]);

    useEffect(() => {
        if (numericId) {
            dispatch(surveyActions.getAllSurveys(numericId));
            dispatch(aprobacionActions.getBloqueo(numericId, 'CONSTITUCION'));
            // Las solicitudes las carga AprobacionesList (evita un fetch duplicado).
        }
    }, [numericId, dispatch]);

    useEffect(() => {
        if (debeVerEncuesta === true && cerrado) {
            setShowInvitation(true);
        } else {
            setShowInvitation(false);
        }
    }, [debeVerEncuesta, cerrado]);

    useEffect(() => {
        if (numericId) {
            setIsLoadingProject(true);
        }
    }, [numericId]);

    useEffect(() => {
        // El proyecto está cargado cuando tenemos projectDetail Y coincide con el ID de la ruta
        if (projectDetail && projectDetail.id === numericId) {
            setIsLoadingProject(false);
        }
    }, [projectDetail, numericId]);

    const pageLoading =
        isLoadingProject || (Boolean(usuario?.id && numericId) && isLoadingUserRol);

    // Cargar informe de avance
    useEffect(() => {
        if (numericId && (planificado || ejecutado || cerrado)) {
            dispatch(informeActions.getInformes(numericId));
        }
    }, [numericId, planificado, ejecutado, cerrado, dispatch]);

    // Setear el informe actual cuando se carga la lista
    /*
    useEffect(() => {
        if (listaInformes && listaInformes.length > 0) {
            setInformeEditar(listaInformes[0]); 
        } else {
            setInformeEditar(null);
        }
    }, [listaInformes]);
    */

    useEffect(() => {
        // Solo para proyectos equipo (P) y personales (A), no para programas
        if (!esPrograma) {
            dispatch(programaActions.getProgramasLista());
        }
    }, [numericId, dispatch, esPrograma]);

    // Cargar resumen agregado cuando se ve un programa en ejecución
    useEffect(() => {
        if (esPrograma && (ejecutado || cerrado) && projectId) {
            dispatch(programaActions.getResumenAgregado(projectId));
        }
    }, [projectId, esPrograma, ejecutado, cerrado, dispatch]);

    const handleOpenInformeModal = () => {
        setInformeEditar(null);
        setShowInformeModal(true);
    };

    const handleCloseInformeModal = () => {
        setShowInformeModal(false);
        setInformeEditar(null);
    };

    const handleEditInforme = (informe) => {
        setInformeEditar(informe);
        setShowInformeModal(true);
    };

    const handleDeleteInforme = (informeId) => {
        if (window.confirm('¿Está seguro de eliminar este informe?')) {
            dispatch(informeActions.deleteInforme(informeId, numericId));
        }
    };

    const totalesAprobados = React.useMemo(() => {
        if (!listaSolicitudes || listaSolicitudes.length === 0) return { tiempo: 0, dolares: 0, cantidad: 0 };

        const aprobadas = listaSolicitudes.filter(sol => sol.estado === 'Aprobado');
        return aprobadas
            .reduce((acc, sol) => {
                let impacto = { tiempo: 0, dolares: 0 };

                try {
                    // Manejar si viene como string o como objeto
                    impacto = typeof sol.analisis_impacto === 'string'
                        ? JSON.parse(sol.analisis_impacto)
                        : (sol.analisis_impacto || impacto);
                } catch (e) {
                    console.error("Error parseando impacto", e);
                }

                return {
                    tiempo: acc.tiempo + Number(impacto.tiempo || 0),
                    dolares: acc.dolares + Number(impacto.dolares || 0),
                    cantidad: aprobadas.length
                };
            }, { tiempo: 0, dolares: 0 });
    }, [listaSolicitudes]);

    const formatCurrency = (value) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);

    // Punto 14: texto plano de lecciones para informes / volcado de IA.
    const leccionesAprendidasTexto = useMemo(
        () => formatLeccionesTexto(leccionesAprendidas),
        [leccionesAprendidas]
    );

    const handleDownloadPDF = async (informe) => {
        try {
            const blob = await pdf(
                <InformeAvancePdf
                    informe={informe}
                    projectDetail={projectDetail}
                    resumenEjecucion={resumenEjecucion}
                    resumenDesempeno={resumenDesempeno}
                    estadisticas={estadisticas}
                    logs={logs}
                    riesgosList={riesgos}
                    leccionesAprendidas={leccionesAprendidas}
                    leccionesAprendidasTexto={leccionesAprendidasTexto}

                    listaSolicitudes={listaSolicitudes || []}
                    listaEncuestas={listaEncuestas || []}
                    alcanceEntregables={alcanceEntregables || []}
                    tiempoFechasCriticas={tiempoFechasCriticas || []}
                    costoEntregable={costoEntregable || []}
                    calidadMetricas={calidadMetricas || []}
                    todo={todo || []}

                    totalesAprobados={totalesAprobados}
                    presupuesto={presupuesto}
                    ganttSummary={ganttSummary}
                />
            ).toBlob();

            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `Informe_Avance_${projectDetail?.nombre}_${informe.nombre_persona}_${new Date(informe.fecha_informe).toLocaleDateString('es-ES').replace(/\//g, '-')}.pdf`;
            link.click();
            URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Error al generar PDF:', error);
            alert('Error al generar el PDF');
        }
    };

    const handleDownloadChangeControlPDF = async (solicitud) => {
        try {
            // Generamos el blob manualmente solo al hacer click
            const blob = await pdf(
                <ChangeControlPdf data={solicitud} proyecto={projectDetail} directorProyecto={directorProyecto} />
            ).toBlob();

            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `Solicitud_Cambio_${solicitud.id}_${projectDetail?.nombre}.pdf`;
            link.click();
            URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Error al generar PDF de Control de Cambio:', error);
            alert('Hubo un error al generar el PDF. Asegúrese de que todos los campos obligatorios tengan texto.');
        }
    };


    const handleAcceptInvitation = () => {
        setShowInvitation(false);
        setModoEdicion(false);
        setShowVoluntarySurvey(true); // Abre el modal de las preguntas
    };

    const handleRejectInvitation = () => {
        setShowInvitation(false);
        dispatch(surveyActions.rejectSurvey(numericId));
    };

    const calcularPromedioEncuesta = (encuesta) => {
        const campos = [
            'comunicacion', 'rapidez_respuesta', 'manejo_reuniones',
            'cumplimiento_plazos', 'cumplimiento_alcance', 'calidad_entregado',
            'nivel_capacitaciones', 'gestion_documentacion', 'experiencia_director',
            'satisfaccion_general'
        ];

        const suma = campos.reduce((acc, campo) => acc + (encuesta[campo] || 0), 0);
        return (suma / campos.length).toFixed(1);
    };

    const calculateTotalCost = () => {
        let total = 0
        if (costoEntregable) {
            costoEntregable.forEach((cost) => {
                total += parseFloat(cost.costo || 0)
            });
        }
        return total
    }

    useEffect(() => {
        const totalEntregables = calculateTotalCost()
        const totalPresupuesto =
            parseFloat(costoReservaContingencia || 0) +
            parseFloat(costoReservaGestion || 0) +
            totalEntregables

        setPresupuesto(totalPresupuesto)
    }, [costoReservaContingencia, costoReservaGestion, costoEntregable])

    useEffect(() => {
        if (!alcanceEntregables || !Array.isArray(alcanceEntregables)) return;

        const nombresAlcance = alcanceEntregables.map(ent =>
            typeof ent === 'string' ? ent : ent.nombre
        );

        // 1. Sincronizar Calidad
        const currentCalidadNames = (calidadMetricas || []).map(m => m.entregable);
        if (JSON.stringify(currentCalidadNames) !== JSON.stringify(nombresAlcance)) {
            setCalidadMetricas(nombresAlcance.map(nombre => {
                const existing = (calidadMetricas || []).find(m => m.entregable === nombre);
                return existing || { entregable: nombre, metrica: '' };
            }));
        }

        // 2. Sincronizar Hitos (Solo estructura)
        const hitosActuales = tiempoFechasCriticas || [];
        const hitosManuales = hitosActuales.filter(h => !nombresAlcance.includes(h.description));
        const hitosDeAlcance = alcanceEntregables.map(ent => {
            const nombre = typeof ent === 'string' ? ent : ent.nombre;
            const existing = hitosActuales.find(h => h.description === nombre);
            // Si no existe, se crea con date: null (se editará en Hitos)
            return existing || { description: nombre, date: null, completado: false, fecha_hito: null };
        });

        const nuevosHitos = [...hitosManuales, ...hitosDeAlcance];
        if (JSON.stringify(hitosActuales) !== JSON.stringify(nuevosHitos)) {
            setTiempoFechasCriticas(nuevosHitos);
        }

        // 3. Sincronizar Costos (Solo estructura)
        const costosActuales = costoEntregable || [];
        const nuevosCostos = alcanceEntregables.map(ent => {
            const nombre = typeof ent === 'string' ? ent : ent.nombre;
            const existing = costosActuales.find(c => c.entregable === nombre);
            // El deadline lo pondrá el EFECTO 2
            return existing || { entregable: nombre, costo: 0, deadline: null };
        });

        if (JSON.stringify(costosActuales) !== JSON.stringify(nuevosCostos)) {
            setCostoEntregable(nuevosCostos);
        }

    }, [alcanceEntregables]);


    // EFECTO 2: Sincronización de Fechas (De Hitos -> Alcance y Costos)
    useEffect(() => {
        if (!tiempoFechasCriticas) return;

        // Actualizar Deadlines en Alcance
        const alcanceActualizado = alcanceEntregables.map(ent => {
            const nombre = typeof ent === 'string' ? ent : ent.nombre;
            const hitoMatch = tiempoFechasCriticas.find(h => h.description === nombre);

            if (hitoMatch && hitoMatch.date !== (ent.deadline || null)) {
                return { ...(typeof ent === 'string' ? { nombre: ent } : ent), deadline: hitoMatch.date };
            }
            return ent;
        });

        if (JSON.stringify(alcanceEntregables) !== JSON.stringify(alcanceActualizado)) {
            setAlcanceEntregables(alcanceActualizado);
        }

        // Actualizar Deadlines en Costos
        const costosActualizados = (costoEntregable || []).map(costo => {
            const hitoMatch = tiempoFechasCriticas.find(h => h.description === costo.entregable);
            if (hitoMatch && hitoMatch.date !== (costo.deadline || null)) {
                return { ...costo, deadline: hitoMatch.date };
            }
            return costo;
        });

        if (JSON.stringify(costoEntregable) !== JSON.stringify(costosActualizados)) {
            setCostoEntregable(costosActualizados);
        }

    }, [tiempoFechasCriticas]);

    const handleMultipleTipoInforme = event => {
        const selectedOptions = Array.from(event.target.selectedOptions, option => option.value);
        const newTiposInformes = !tiposInformes ? [] : [...tiposInformes];

        selectedOptions.forEach(option => {
            if (!newTiposInformes.includes(option)) {
                newTiposInformes.push(option);
            } else {
                newTiposInformes.splice(newTiposInformes.indexOf(option), 1);
            }
        });

        setTiposInformes(newTiposInformes);
    }

    function handleSubmit(event) {
        event.preventDefault();
        let payload = {
            numeroProyecto,
            nombreProyecto,
            directorProyecto,
            patrocinadorProyecto,
            departamento,
            informacionBreve,
        };
        payload = appendActaDeInicio(payload);
        dispatch(projectActions.updateProject(routeParams.id, payload));
    }

    function handleSubmitDatosGenerales(event) {
        event.preventDefault();
        let payload = {
            nombreProyecto,
            directorProyecto,
            patrocinadorProyecto,
            departamento,
            informacionBreve,
            tipoProyecto,
        };

        dispatch(projectActions.updateProjectGeneralData(routeParams.id, payload));
    }

    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }

        if (showNotification) {
            const { show, isSuccess, message } = showNotification;
            if (show === true) {
                if (isSuccess === true) {
                    toast.success(message)
                } else {
                    toast.error("Ocurrio un error, intentelo nuevamente")
                }
            }
        }
    }, [showNotification])

    // console.log({usuario});

    const appendActaDeInicio = initialPayload => {
        let result = {
            ...initialPayload,
            pendienteAsignacion,
            documentacionAdjunta,
            contrato,
            casoNegocio,
            enunciadoTrabajo,
            portafolio: portafolio ?? null,
            programa_id: programaId,
            ...(programa && { programa }),
            ...(justificacion && { justificacion }),
            ...(descripcion && { descripcion }),
            ...(analisisViabilidad && { analisisViabilidad }),
            ...(objetivoCosto && { objetivoCosto }),
            ...(objetivoPlazo && { objetivoPlazo }),
            ...(objetivoDesempeno && { objetivoDesempeno }),
            ...(objetivoDescripcion && { objetivoDescripcion }),
            ...(alcanceEntregables && { alcanceEntregables }),
            ...(tiempoDuracion && { tiempoDuracion }),
            ...(tiempoFechasCriticas && { tiempoFechasCriticas }),
            ...(costoEntregable && { costoEntregable }),
            ...(costoReservaContingencia && { costoReservaContingencia }),
            ...(costoReservaGestion && { costoReservaGestion }),
            ...(costoReservaContingenciaReal && { costoReservaContingenciaReal }),
            ...(costoReservaGestionReal && { costoReservaGestionReal }),
            ...(calidadMetricas && { calidadMetricas }),
            ...(riesgos && { riesgos }),
            ...(recursosRequeridos && { recursosRequeridos }),
            ...(supuestos && { supuestos }),
            ...(restricciones && { restricciones }),
            ...(maxDesvioPresupuesto && { maxDesvioPresupuesto }),
            ...(maxDesvioTiempo && { maxDesvioTiempo }),
            ...(autorizadoFirmasExternas && { autorizadoFirmasExternas }),
            ...(tareasFunciones && { tareasFunciones }),
            ...(tiposInformes && { tiposInformes }),
            ...(incentivo && { incentivo }),
            ...(plazoPeriodo && { plazoPeriodo }),
            ...(maxDesviacionPeriodo && { maxDesviacionPeriodo }),
            ...(leccionesAprendidas && { leccionesAprendidas }),
            ...(beneficios && { beneficios }),
            autoridadControlCambios
        }

        return result;
    }

    const handleChangeTab = (key) => {
        setActiveKey(key)
        if (key === 'to-do') {
            dispatch(projectActions.getTasksById({
                idProject: routeParams.id,
                done: false,
                tipo: taskTipoFilter,
                interesadoId: taskInteresadoFilter,
                prioridad: taskPrioridadFilter
            }))
        }
        if (key === 'project-management') {
            dispatch(kanbanActions.fetch({ projectId: routeParams.id }))
        }
        if (key === 'Matriz-Interesados' || key === 'Crear-Interesado') {
            dispatch(projectActions.getInteresadoList(routeParams.id));
            dispatch(rolProyectoActions.getUsuariosProyectoRequest(routeParams.id));
        }
        if (key === 'Analisis-ambiental') {
            // dispatch(projectActions.getAnalisisAmbientalRequest({ proyectoId: routeParams.id }))
        }
    }

    useEffect(() => {
        if (esProyectoEquipoAgil && pestanasNoAptasParaAgil.includes(activeKey)) {
            setActiveKey('general');
        }
        if (esProyectoPredictivo && activeKey === 'project-management') {
            setActiveKey('general');
        }
    }, [esProyectoEquipoAgil, esProyectoPredictivo, activeKey]);

    const cargarTareas = (overrides = {}) => {
        if (!routeParams.id) return;
        const done = overrides.done !== undefined ? overrides.done : taskFilter;
        const tipo = overrides.tipo !== undefined ? overrides.tipo : taskTipoFilter;
        const interesadoId = overrides.interesadoId !== undefined ? overrides.interesadoId : taskInteresadoFilter;
        const prioridad = overrides.prioridad !== undefined ? overrides.prioridad : taskPrioridadFilter;
        dispatch(projectActions.getTasksById({
            idProject: routeParams.id,
            done,
            tipo,
            interesadoId,
            prioridad
        }));
    };

    const handleFilterChange = (e) => {
        const value = e.target.value;
        setTaskFilter(value);
        // recargar tareas con el filtro nuevo (si ya estamos en la pestaña TO DO)
        if (activeKey === "to-do") {
            cargarTareas({ done: value });
        }
    };

    const handleTipoFilterChange = (e) => {
        const value = e.target.value;
        setTaskTipoFilter(value);
        if (activeKey === "to-do") cargarTareas({ tipo: value });
    };

    const handleInteresadoFilterChange = (e) => {
        const value = e.target.value;
        setTaskInteresadoFilter(value);
        if (activeKey === "to-do") cargarTareas({ interesadoId: value });
    };

    const handlePrioridadFilterChange = (e) => {
        const value = e.target.value;
        setTaskPrioridadFilter(value);
        if (activeKey === "to-do") cargarTareas({ prioridad: value });
    };

    const isTodoOrKanban = () => (activeKey === 'to-do' || activeKey === 'project-management' || activeKey === 'Analisis-ambiental' || activeKey === 'gantt' || activeKey === 'pizarra' || activeKey === 'scrum' || activeKey === 'documentacion')


    function validateForm() {
        return nombreProyecto.length > 0
            && directorProyecto.length > 0
            && patrocinadorProyecto.length > 0
            && departamento.length > 0
            && informacionBreve.length > 0
            && tipoProyecto;
    }

    function showDuration(value) {
        const duration = moment.duration(value, 'd');
        const years = duration.years();
        const months = duration.months();
        const days = duration.days();
        let durationString = '';
        if (years > 0) {
            durationString += `${years} año${years > 1 ? 's' : ''}`;
        }
        if (months > 0) {
            durationString += `${durationString ? ', ' : ''}${months} mes${months > 1 ? 'es' : ''}`;
        }
        if (days > 0) {
            durationString += `${durationString ? ', y ' : ''}${days} dia${days > 1 ? 's' : ''}`;
        }
        return durationString;
    }

    const toggleEdit = () => {
        setEditMode(!editMode)
    }

    const addTaskHandler = task => {
        dispatch(projectActions.insertToDoTask(
            { ...task, proyectoId: routeParams.id, dueDate: moment(task.dueDate, 'DD/MM/YYYY').format('YYYY-MM-DD') },
            {
                done: taskFilter,
                tipo: taskTipoFilter,
                interesadoId: taskInteresadoFilter,
                prioridad: taskPrioridadFilter
            }
        ))
    }

    const doneTask = (taskId, closeDate, observacion) => {
        dispatch(projectActions.doneTask(taskId, closeDate, observacion, {
            done: taskFilter,
            tipo: taskTipoFilter,
            interesadoId: taskInteresadoFilter,
            prioridad: taskPrioridadFilter
        }));
    };

    const handleRefresh = () => {
        dispatch(projectActions.getProjectDetailRequest(routeParams.id));
        if (activeKey === 'Matriz-Interesados' || activeKey === 'Crear-Interesado') {
            dispatch(projectActions.getInteresadoList(routeParams.id));
            dispatch(rolProyectoActions.getUsuariosProyectoRequest(routeParams.id));
        }
        if (activeKey === 'to-do') {
            dispatch(projectActions.getTasksById({
                idProject: routeParams.id,
                done: taskFilter,
                tipo: taskTipoFilter,
                interesadoId: taskInteresadoFilter,
                prioridad: taskPrioridadFilter
            }));
        }
        if (activeKey === 'project-management') {
            dispatch(kanbanActions.fetch({ projectId: routeParams.id }));
        }
    };

    const getPlazoPeriodoTitle = () => {
        const title = values.filter(val => val.clave === plazoPeriodo)[0]?.valor
        return title || 'Seleccionar periodo';
    }

    const getDesviacionPeriodoTitle = () => {
        const title = values.filter(val => val.clave === maxDesviacionPeriodo)[0]?.valor
        return title || 'Seleccionar periodo';
    }

    const [resumenEjecucion, setResumenEjecucion] = useState({
        alcance: 0,
        hitos: 0,
        costoDesviacion: 0,
        calidad: 0,
        beneficios: 0,
        gantt: 0,
        riesgoPromedio: null, // H, M, L
    });

    const setPorcentajeCompletado = useCallback((key, percentage) => {
        setResumenEjecucion(prev => ({ ...prev, [key]: percentage }));
    }, [setResumenEjecucion]); // Solo depende de setResumenEjecucion, que es estable.


    const setRiesgoPromedio = useCallback((riesgo) => {
        setResumenEjecucion(prev => ({ ...prev, riesgoPromedio: riesgo }));
    }, [setResumenEjecucion]);

    // Nuevo estado para Desempeño
    const [resumenDesempeno, setResumenDesempeno] = useState({
        eficiencia: 0,
        cronograma: 0,
        alcance: 0,
        hitos: 0,
        costos: 0,
        todo: 0,
        beneficios: 0,
        // Aquí puedes añadir más indicadores a futuro (ej. calidadDesempeno: 0)
    });

    // Callback para actualizar el desempeño
    const setDesempenoValue = useCallback((key, percentage) => {
        setResumenDesempeno(prev => ({ ...prev, [key]: percentage }));
    }, []);

    const [ganttSummary, setGanttSummary] = useState(null);
    const handleGanttSummary = useCallback((summary) => {
        setGanttSummary(summary);
    }, []);

    const resumenDesempenoChart = useMemo(() => {
        if (esActividad) {
            const result = {
                todo: resumenDesempeno.todo,
            };
            if (mostrarKanban) {
                result.eficiencia = resumenDesempeno.eficiencia;
            }
            if (tipoProyecto?.toString() === TIPO_PROYECTO_PREDICTIVO || tipoProyecto?.toString() === TIPO_PROYECTO_HIBRIDO) {
                result.cronograma = resumenDesempeno.cronograma;
            }
            return result;
        }
        if (esProyectoEquipoAgil) {
            return {
                eficiencia: resumenDesempeno.eficiencia,
                todo: resumenDesempeno.todo,
            };
        }
        if (esProyecto) {
            const { beneficios, ...rest } = resumenDesempeno;
            return rest;
        }
        return resumenDesempeno;
    }, [esActividad, esProyectoEquipoAgil, esProyecto, resumenDesempeno, mostrarKanban, tipoProyecto]);

    useEffect(() => {
        if (esProyectoEquipoAgil && activeTabSummary === 'ejecucion') {
            setActiveTabSummary('desempeno');
        }
    }, [esProyectoEquipoAgil, activeTabSummary]);

    const goruHoyPanelProps = useMemo(
        () => ({
            proyectoId: numericId,
            usuario,
            projectDetail,
            resumenEjecucion,
            resumenDesempeno,
            estadisticas,
            logs,
            riesgosList: riesgos,
            listaSolicitudes: listaSolicitudes || [],
            listaEncuestas: listaEncuestas || [],
            alcanceEntregables: alcanceEntregables || [],
            tiempoFechasCriticas: tiempoFechasCriticas || [],
            costoEntregable: costoEntregable || [],
            calidadMetricas: calidadMetricas || [],
            todo: todo || [],
            totalesAprobados,
            presupuesto,
            ganttSummary,
            leccionesAprendidas: leccionesAprendidasTexto,
        }),
        [
            numericId,
            usuario,
            projectDetail,
            resumenEjecucion,
            resumenDesempeno,
            estadisticas,
            logs,
            riesgos,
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
            leccionesAprendidasTexto,
        ],
    );

    // Handler para abrir modal
    const handleOpenConfig = () => {
        if (!usuario) {
            console.error("Usuario autenticado no disponible.");
            setShowRoleModal(true);
            return;
        }
        const empresaIdRaw = usuario.empresa ?? usuario.Empresa?.id ?? usuario.empresa_id;
        const empresaId = empresaIdRaw != null && empresaIdRaw !== "" ? Number(empresaIdRaw) : NaN;
        if (!Number.isFinite(empresaId)) {
            toast.error("Su usuario no tiene empresa asignada. Asigne una empresa al perfil para invitar colaboradores.");
            setShowRoleModal(true);
            return;
        }
        dispatch(sessionActions.getUsuariosByEmpresa(empresaId));
        setShowRoleModal(true);
    };

    // Handler para cerrar modal
    const handleCloseConfig = () => {
        setShowRoleModal(false);
    };

    return (
        <div className="page-menu-container">

            {pageLoading ? (
                <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
                    <div className="spinner-border text-primary" role="status" style={{ width: '3rem', height: '3rem' }}>
                        <span className="sr-only">Cargando proyecto...</span>
                    </div>
                </div>
            ) : (
                <>

                    {/* Renderizar el Modal Configuración */}
                    <RoleSettingsModal
                        show={showRoleModal}
                        handleClose={handleCloseConfig}
                        projectId={routeParams.id}
                        projectDetail={projectDetail}
                    />
                    <Tab.Container defaultActiveKey="general" activeKey={activeKey} onSelect={setActiveKey}>

                        <div className="header-wrapper">
                            {/* Fila Superior: Título y Botones */}
                            <div className="d-flex justify-content-between align-items-center flex-wrap px-4 pt-3 pb-2">

                                {/* Título */}
                                <div className="title-container mb-2 mb-md-0">
                                    <h1 className="blue text-capitalize mb-0">{nombreProyecto}</h1>
                                </div>

                                {/* Botones de Acción (widget-container) */}
                                <div className="widget-container d-inline-flex align-items-center flex-wrap flex-shrink-0 gap-2">
                                    {/* Botón de Configuración */}
                                    {!cerrado && puede(PermProy.PROYECTO_MIEMBROS_VER) && (
                                        <>
                                            <div className="green d-flex align-items-center" style={{ cursor: 'pointer' }} onClick={handleOpenConfig}>
                                                <i className="bi bi-gear-fill mr-2" />
                                                <span>Configuración</span>
                                            </div>
                                            <div className="vertical-separator mx-3" style={{ borderLeft: '1px solid #ccc', height: '20px' }}></div>
                                        </>
                                    )}

                                    {!isTodoOrKanban() && !(activeKey === 'Crear-Interesado' || activeKey === 'Matriz-Interesados') && (
                                        <>
                                            {!cerrado && puede(PermProy.PROYECTO_CONFIG_GEST) && (
                                                <>
                                                    <div className="green d-flex align-items-center" style={{ cursor: 'pointer' }} onClick={() => toggleEdit()}>
                                                        <i className={`bi ${!editMode ? 'bi-pencil-square' : 'bi-eye'} mr-2`} />
                                                        <span>{editMode ? 'Visualizar' : 'Editar'}</span>
                                                    </div>
                                                    <div className="vertical-separator mx-3" style={{ borderLeft: '1px solid #ccc', height: '20px' }}></div>
                                                </>
                                            )}

                                            {/* Botón Enviar a Aprobación para Acta de Constitución */}
                                            {activeKey === 'constitution' && !cerrado && puede(PermProy.CONSTITUCION_GEST) && (
                                                <>
                                                    <div
                                                        className="d-flex align-items-center text-primary"
                                                        style={{ cursor: 'pointer', fontWeight: '500' }}
                                                        onClick={() => {
                                                            setAprobacionModuloActual('CONSTITUCION');
                                                            setShowSolicitarAprobacionModal(true);
                                                        }}
                                                        title="Enviar Acta de Constitución a flujo de firmas"
                                                    >
                                                        <i className="bi bi-send-check mr-2" />
                                                        <span>Enviar a Aprobación</span>
                                                    </div>
                                                    <div className="vertical-separator mx-3" style={{ borderLeft: '1px solid #ccc', height: '20px' }}></div>
                                                </>
                                            )}

                                            <div className="download-document">
                                                {(activeKey === 'general' || activeKey === 'constitution' || activeKey === 'riesgos' || activeKey === 'alcance' || activeKey === 'hitos' || activeKey === 'costos' || activeKey === 'calidad') && (
                                                    <DownloadPdfButton reportPrefix="Proyecto" pdfReport={<ProyectoPdf proyecto={projectDetail} disabled />}>
                                                        <div className="green d-flex align-items-center" style={{ cursor: 'pointer' }}>
                                                            <i className="bi bi-cloud-download mr-2 disabled" />
                                                            <span>Descargar Acta</span>
                                                        </div>
                                                    </DownloadPdfButton>
                                                )}
                                            </div>
                                        </>
                                    )}

                                    {/* Botones de Interesados */}
                                    {activeKey === 'Matriz-Interesados' && !cerrado && puede(PermProy.INTERESADOS_GEST) && (
                                        <div className="green d-flex align-items-center" style={{ cursor: 'pointer' }} onClick={() => setActiveKey('Crear-Interesado')}>
                                            <i className="bi bi-plus-circle mr-2" /> Crear Interesado
                                        </div>
                                    )}

                                    {activeKey === 'Crear-Interesado' && !cerrado && (
                                        <>
                                            <div className="vertical-separator mx-3" style={{ borderLeft: '1px solid #ccc', height: '20px' }}></div>
                                            <div className="green d-flex align-items-center" style={{ cursor: 'pointer' }} onClick={() => setActiveKey('Matriz-Interesados')}>
                                                <i className="bi bi-arrow-left mr-2" /> Volver a Ver Interesados
                                            </div>
                                        </>
                                    )}
                                    {!cerrado && (esProyecto || esPrograma) && puede(PermProy.PROYECTO_CONFIG_GEST) && (
                                        <>
                                            <div className="green d-flex align-items-center" style={{ cursor: 'pointer' }} onClick={() => setShowConfigNotificacionesModal(true)} title="Configurar notificaciones del proyecto">
                                                <i className="bi bi-bell mr-2" />
                                                <span>Configurar notificaciones</span>
                                            </div>
                                        </>
                                    )}

                                    <div className="vertical-separator mx-3" style={{ borderLeft: '1px solid #ccc', height: '20px' }}></div>
                                    <div className="green d-flex align-items-center" style={{ cursor: 'pointer' }} onClick={handleRefresh} title="Refrescar datos del proyecto">
                                        <i className="bi bi-arrow-clockwise mr-2" />
                                        <span>Refrescar</span>
                                    </div>
                                </div>
                            </div>

                            {/* Fila Inferior: Navegación de Pestañas */}
                            <div className="tabbed-form-responsive px-4">
                                <Nav
                                    activeKey={activeKey}
                                    className="nav-tabs blue nav-responsive-scroll"
                                    onSelect={handleChangeTab}
                                >
                                    {puede(PermProy.PROYECTO_CONFIG_VER) && (
                                        <Nav.Item>
                                            <Nav.Link eventKey="general">Datos Generales</Nav.Link>
                                        </Nav.Item>
                                    )}
                                    {(planificado || ejecutado || cerrado) && (
                                        <>
                                            {(esPrograma) && puede(PermProy.BENEFICIOS_VER) && (
                                                <Nav.Item><Nav.Link eventKey="beneficios">Beneficios</Nav.Link></Nav.Item>
                                            )}
                                        </>
                                    )}
                                    {puede(PermProy.CONSTITUCION_VER) && (
                                        <Nav.Item>
                                            <Nav.Link eventKey="constitution">Acta de Constitución</Nav.Link>
                                        </Nav.Item>
                                    )}
                                    {(planificado || ejecutado || cerrado) && (
                                        <>
                                            {puede(PermProy.INTERESADOS_VER) && (
                                                <>
                                                    <Nav.Item><Nav.Link eventKey="Matriz-Interesados">Interesados</Nav.Link></Nav.Item>
                                                    <Nav.Item><Nav.Link eventKey="horas">Horas Registradas</Nav.Link></Nav.Item>
                                                </>
                                            )}
                                            {(!esActividad && !esPrograma) && puede(PermProy.ANALISIS_AMBIENTAL_VER) && (
                                                <Nav.Item><Nav.Link eventKey="Analisis-ambiental">Analisis Ambiental</Nav.Link></Nav.Item>
                                            )}
                                            {mostrarPestanasEstandar && mostrarPestanasNoAptasParaAgil && (
                                                <>
                                                    {puede(PermProy.ALCANCE_VER) && (
                                                        <Nav.Item><Nav.Link eventKey="alcance">Alcance</Nav.Link></Nav.Item>
                                                    )}
                                                    {puede(PermProy.HITOS_VER) && (
                                                        <Nav.Item><Nav.Link eventKey="hitos">Hitos</Nav.Link></Nav.Item>
                                                    )}
                                                    {puede(PermProy.COSTOS_VER) && (
                                                        <Nav.Item><Nav.Link eventKey="costos">Costos</Nav.Link></Nav.Item>
                                                    )}
                                                </>
                                            )}
                                            {(!esActividad && !esPrograma) && mostrarPestanasNoAptasParaAgil && puede(PermProy.CALIDAD_VER) && (
                                                <Nav.Item><Nav.Link eventKey="calidad">Calidad</Nav.Link></Nav.Item>
                                            )}
                                            {mostrarPestanasEstandar && mostrarPestanasNoAptasParaAgil && puede(PermProy.RIESGOS_VER) && (
                                                <Nav.Item><Nav.Link eventKey="riesgos">Riesgos</Nav.Link></Nav.Item>
                                            )}
                                            {mostrarPestanasNoAptasParaAgil && puede(PermProy.GANTT_VER) && (
                                                <Nav.Item><Nav.Link eventKey="gantt">{esPrograma ? "Roadmap" : "Gantt"}</Nav.Link></Nav.Item>
                                            )}
                                            {puede(PermProy.TODO_VER) && (
                                                <Nav.Item><Nav.Link eventKey="to-do" >To Do</Nav.Link></Nav.Item>
                                            )}
                                            {mostrarKanban && puede(PermProy.KANBAN_VER) && (
                                                <Nav.Item><Nav.Link eventKey="project-management">Kanban</Nav.Link></Nav.Item>
                                            )}
                                            {esPrograma && puede(PermProy.PROGRAMA_PROYECTOS_VER) && (
                                                <Nav.Item><Nav.Link eventKey="proyectos-programa">Proyectos</Nav.Link></Nav.Item>
                                            )}

                                            {esProyectoScrum && puede(PermProy.SCRUM_VER) && (
                                                <Nav.Item><Nav.Link eventKey="scrum">Scrum</Nav.Link></Nav.Item>
                                            )}
                                            {puede(PermProy.SCRUM_VER) && (
                                                <Nav.Item><Nav.Link eventKey="documentacion">Documentación</Nav.Link></Nav.Item>
                                            )}
                                            {(!esActividad && !esPrograma) && puede(PermProy.PIZARRA_VER) && (
                                                <Nav.Item><Nav.Link eventKey="pizarra">Pizarra</Nav.Link></Nav.Item>
                                            )}
                                        </>
                                    )}
                                </Nav>
                            </div>
                        </div>


                        <div className="container">
                            {/* <h1 className="orange">Creación de Nuevo Proyecto</h1> */}
                            <br />
                            <Tab.Content>
                                <Tab.Pane eventKey="general"><Form className="blue" >
                                    <Form.Group controlId="proyecto">
                                        <Form.Label>{esActividad ? "Proyecto Personal" : esPrograma ? "Nombre del Programa" : "Proyecto Equipo"}</Form.Label>
                                        <Form.Control
                                            disabled={!editMode}
                                            autoComplete="off"
                                            type="text"
                                            value={nombreProyecto}
                                            onChange={e => setNombreProyecto(e.target.value)}
                                        />
                                    </Form.Group>
                                    <Form.Group controlId="directorProyecto">
                                        <Form.Label>{esActividad ? "Director del Proyecto Personal" : esPrograma ? "Director del Programa" : "Director del Proyecto Equipo"}</Form.Label>
                                        <Form.Control
                                            disabled={!editMode}
                                            autoComplete="off"
                                            type="text"
                                            value={directorProyecto}
                                            onChange={e => setDirectorProyecto(e.target.value)}
                                        />
                                    </Form.Group>

                                    <Form.Group controlId="patrocinadorProyecto">
                                        <Form.Label>{esActividad ? "Patrocinador del Proyecto Personal" : esPrograma ? "Patrocinador del Programa" : "Patrocinador del Proyecto Equipo"}</Form.Label>
                                        <Form.Control
                                            disabled={!editMode}
                                            autoComplete="off"
                                            type="text"
                                            value={patrocinadorProyecto}
                                            onChange={e => setPatrocinadorProyecto(e.target.value)}
                                        />
                                    </Form.Group>

                                    <Form.Group controlId="departamento">
                                        <Form.Label>Departamento</Form.Label>
                                        <Form.Control
                                            disabled={!editMode}
                                            autoComplete="off"
                                            type="text"
                                            value={departamento}
                                            onChange={e => setDepartamento(e.target.value)}
                                        />
                                    </Form.Group>

                                    <Form.Group controlId="informacionBreve">
                                        <Form.Label>Información breve</Form.Label>
                                        <Form.Control
                                            disabled={!editMode}
                                            autoComplete="off"
                                            type="text"
                                            value={informacionBreve}
                                            as="textarea"
                                            rows={2}
                                            onChange={e => setInformacionBreve(e.target.value)}
                                        />
                                    </Form.Group>

                                    {mostrarAsistenteIA && !(planificado || ejecutado || cerrado) && (
                                        <GoruQueHacemosHoyPanel
                                            {...goruHoyPanelProps}
                                            popupUrl={iaConfig.popup_url}
                                            popupNombre={iaConfig.popup_nombre}
                                            compact
                                        />
                                    )}

                                    {!esPrograma && (
                                        <Form.Group controlId="tipoProyecto">
                                            <Form.Label>{esActividad ? "Tipo de Proyecto Personal" : esPrograma ? "Tipo de Programa" : "Tipo de Proyecto Equipo"}</Form.Label>
                                            <Form.Control
                                                disabled={!editMode || ejecutado}
                                                as="select"
                                                className="form-select"
                                                value={tipoProyecto}
                                                onChange={(e) => { setTipoProyecto(e.target.value) }}
                                            >
                                                <option value="">Elija el tipo de {esActividad ? "Proyecto Personal" : esPrograma ? "Programa" : "Proyecto Equipo"}...</option>
                                                {tipoProyectoList.map(tipo => (
                                                    <option key={tipo.id} value={tipo.id}>{tipo.nombre}</option>
                                                ))}
                                            </Form.Control>
                                        </Form.Group>
                                    )}
                                    {(planificado || ejecutado || cerrado) && (
                                        <div className="summary-section mt-5">
                                            <hr className="mb-4" />
                                            {mostrarAsistenteIA && (
                                                <GoruQueHacemosHoyPanel
                                                    {...goruHoyPanelProps}
                                                    popupUrl={iaConfig.popup_url}
                                                    popupNombre={iaConfig.popup_nombre}
                                                />
                                            )}
                                            <Tab.Container activeKey={activeTabSummary} onSelect={(k) => setActiveTabSummary(k)}>
                                                <Nav variant="tabs" className="justify-content-start mb-4 custom-tabs-style">
                                                    {((!esActividad && !esProyectoEquipoAgil) || (esActividad && (tipoProyecto?.toString() === TIPO_PROYECTO_PREDICTIVO || tipoProyecto?.toString() === TIPO_PROYECTO_HIBRIDO))) && (ejecutado || cerrado) && (
                                                        <>
                                                            <Nav.Item>
                                                                <Nav.Link eventKey="ejecucion" className="px-4 py-2">
                                                                    <i className="bi bi-graph-up-arrow mr-2"></i>Resumen de Ejecución
                                                                </Nav.Link>
                                                            </Nav.Item>
                                                        </>
                                                    )}
                                                    {(ejecutado || cerrado) && (
                                                        <Nav.Item>
                                                            <Nav.Link eventKey="desempeno" className="px-4 py-2">
                                                                <i className="bi bi-speedometer2 mr-2"></i>Resumen de Desempeño
                                                            </Nav.Link>
                                                        </Nav.Item>
                                                    )}

                                                    {esProyectoScrum && puede(PermProy.SCRUM_VER) && (ejecutado || cerrado) && (
                                                        <Nav.Item>
                                                            <Nav.Link eventKey="indicadores-agil-resumen" className="px-4 py-2">
                                                                <i className="bi bi-bar-chart-line me-1"></i>Indicadores Ágil
                                                            </Nav.Link>
                                                        </Nav.Item>
                                                    )}

                                                    {puede(PermProy.ENCUESTAS_VER) && (
                                                        <Nav.Item>
                                                            <Nav.Link eventKey="encuesta" className="px-4 py-2">
                                                                <i className="bi bi-journal-bookmark mr-2"></i>Encuesta de satisfacción
                                                            </Nav.Link>
                                                        </Nav.Item>
                                                    )}

                                                    {puede(PermProy.HISTORIAL_VER) && (
                                                        <Nav.Item>
                                                            <Nav.Link eventKey="historial" className="px-4 py-2">
                                                                <i className="bi bi-clock-history me-2"></i>Historial de Estados
                                                            </Nav.Link>
                                                        </Nav.Item>
                                                    )}
                                                    {puede(PermProy.CONTROL_CAMBIO_VER) && (
                                                        <Nav.Item>
                                                            <Nav.Link eventKey="controlCambio" className="px-4 py-2">
                                                                <i className="bi bi-arrow-left-right mr-2"></i>Control de Cambios
                                                            </Nav.Link>
                                                        </Nav.Item>
                                                    )}
                                                    {puede(PermProy.INFORMES_VER) && (
                                                        <Nav.Item>
                                                            <Nav.Link eventKey="informe" className="px-4 py-2">
                                                                <i className="bi bi-file-earmark-text me-2"></i>Informe de Avance
                                                            </Nav.Link>
                                                        </Nav.Item>
                                                    )}
                                                    <Nav.Item>
                                                        <Nav.Link eventKey="aprobaciones" className="px-4 py-2">
                                                            <i className="bi bi-patch-check-fill me-2"></i>Aprobaciones
                                                        </Nav.Link>
                                                    </Nav.Item>
                                                    {puede(PermProy.LECCIONES_VER) && (
                                                        <Nav.Item>
                                                            <Nav.Link eventKey="lecciones" className="px-4 py-2">
                                                                <i className="bi bi-journal-check me-2"></i>Lecciones Aprendidas
                                                            </Nav.Link>
                                                        </Nav.Item>
                                                    )}

                                                </Nav>

                                                <Tab.Content>
                                                    {((!esActividad && !esProyectoEquipoAgil) || (esActividad && (tipoProyecto?.toString() === TIPO_PROYECTO_PREDICTIVO || tipoProyecto?.toString() === TIPO_PROYECTO_HIBRIDO))) && (ejecutado || cerrado) && (
                                                        <>
                                                            <Tab.Pane eventKey="ejecucion">
                                                                {esPrograma ? (
                                                                    // Para programas: sub-tabs "General" y "Proyectos"
                                                                    <Tab.Container defaultActiveKey="ejecucion-general" activeKey={activeSubTabEjecucion} onSelect={setActiveSubTabEjecucion}>
                                                                        <Nav variant="tabs" className="mb-4">
                                                                            <Nav.Item>
                                                                                <Nav.Link eventKey="ejecucion-general">
                                                                                    <i className="bi bi-graph-up-arrow me-2"></i>General
                                                                                </Nav.Link>
                                                                            </Nav.Item>
                                                                            <Nav.Item>
                                                                                <Nav.Link eventKey="ejecucion-proyectos">
                                                                                    <i className="bi bi-diagram-3 me-2"></i>Proyectos
                                                                                </Nav.Link>
                                                                            </Nav.Item>
                                                                        </Nav>

                                                                        <Tab.Content>
                                                                            <Tab.Pane eventKey="ejecucion-general">
                                                                                {/* PESTAÑA 1: RESUMEN DE EJECUCIÓN - General */}
                                                                                <Row className="mb-4" style={{ rowGap: "50px", alignItems: "end" }}>
                                                                                    {!esActividad && (
                                                                                        <>
                                                                                            <Col md={4} className="d-flex justify-content-center pb-4">
                                                                                                <SummaryChart type="Avance de Alcance" value={resumenEjecucion.alcance} />
                                                                                            </Col>
                                                                                            <Col md={4} className="d-flex justify-content-center pb-4">
                                                                                                <SummaryChart type="Avance de Hitos" value={resumenEjecucion.hitos} />
                                                                                            </Col>
                                                                                            <Col md={4} className="d-flex justify-content-center pb-4">
                                                                                                <SummaryChart type="cost" value={resumenEjecucion.costoDesviacion} />
                                                                                            </Col>
                                                                                            <Col md={4} className="d-flex justify-content-center pb-4">
                                                                                                <SummaryChart type={esPrograma ? "Avance de Beneficios" : "Avance de Calidad"}
                                                                                                    value={esPrograma ? resumenEjecucion.beneficios : resumenEjecucion.calidad} />
                                                                                            </Col>
                                                                                            <Col md={4} className="d-flex justify-content-center pb-4">
                                                                                                <SummaryChart type="risk" value={resumenEjecucion.riesgoPromedio} />
                                                                                            </Col>
                                                                                        </>
                                                                                    )}
                                                                                </Row>
                                                                            </Tab.Pane>

                                                                            <Tab.Pane eventKey="ejecucion-proyectos">
                                                                                {/* Sub-pestaña Proyectos - Resumen Agregado */}
                                                                                <ResumenProgramaAgregado
                                                                                    resumen={resumenAgregadoPrograma}
                                                                                />
                                                                            </Tab.Pane>
                                                                        </Tab.Content>
                                                                    </Tab.Container>
                                                                ) : (
                                                                    // Para proyectos normales: contenido original
                                                                    <>
                                                                        {/* PESTAÑA 1: RESUMEN DE EJECUCIÓN */}
                                                                        <Row className="mb-4" style={{ rowGap: "50px", alignItems: "end" }}>
                                                                            {!esActividad && (
                                                                                <>
                                                                                    <Col md={4} className="d-flex justify-content-center pb-4">
                                                                                        <SummaryChart type="Avance de Alcance" value={resumenEjecucion.alcance} />
                                                                                    </Col>
                                                                                    <Col md={4} className="d-flex justify-content-center pb-4">
                                                                                        <SummaryChart type="Avance de Hitos" value={resumenEjecucion.hitos} />
                                                                                    </Col>
                                                                                    <Col md={4} className="d-flex justify-content-center pb-4">
                                                                                        <SummaryChart type="cost" value={resumenEjecucion.costoDesviacion} />
                                                                                    </Col>
                                                                                    <Col md={4} className="d-flex justify-content-center pb-4">
                                                                                        <SummaryChart type={esPrograma ? "Avance de Beneficios" : "Avance de Calidad"}
                                                                                            value={esPrograma ? resumenEjecucion.beneficios : resumenEjecucion.calidad} />
                                                                                    </Col>
                                                                                    <Col md={4} className="d-flex justify-content-center pb-4">
                                                                                        <SummaryChart type="risk" value={resumenEjecucion.riesgoPromedio} />
                                                                                    </Col>
                                                                                </>
                                                                            )}
                                                                            {(tipoProyecto?.toString() === TIPO_PROYECTO_PREDICTIVO || tipoProyecto?.toString() === TIPO_PROYECTO_HIBRIDO) && (
                                                                                <Col md={4} className="d-flex justify-content-center pb-4">
                                                                                    <SummaryChart type="Avance de Gantt" value={resumenEjecucion.gantt} />
                                                                                </Col>
                                                                            )}
                                                                        </Row>
                                                                    </>
                                                                )}
                                                            </Tab.Pane>
                                                        </>
                                                    )}
                                                    {(ejecutado || cerrado) && (
                                                        <>
                                                            {/* PESTAÑA 2: RESUMEN DE DESEMPEÑO */}
                                                            <Tab.Pane eventKey="desempeno">
                                                                <Row className="mb-4 justify-content-center">
                                                                    <Col md={8} lg={6} className="d-flex justify-content-center pb-4">
                                                                        <SummaryChart
                                                                            type="performance"
                                                                            dataValues={resumenDesempenoChart}
                                                                        />
                                                                    </Col>
                                                                </Row>

                                                                {/* Opcional: Leyenda informativa de los valores */}
                                                                <Row className="justify-content-center">
                                                                    <Col md={8} className="text-center">
                                                                        <Badge bg="success">1.0+ Excelente</Badge>{' '}
                                                                        <Badge bg="warning">0.8 - 1.0 Regular</Badge>{' '}
                                                                        <Badge bg="danger">{"< 0.8 Crítico"}</Badge>
                                                                    </Col>
                                                                </Row>
                                                            </Tab.Pane>
                                                        </>
                                                    )}
                                                    {esProyectoScrum && puede(PermProy.SCRUM_VER) && (
                                                        <Tab.Pane eventKey="indicadores-agil-resumen">
                                                            <AgileIndicators
                                                                projectId={numericId}
                                                                onNavigate={(tab) => {
                                                                    setActiveKey(tab);
                                                                }}
                                                            />
                                                        </Tab.Pane>
                                                    )}
                                                    <Tab.Pane eventKey="encuesta">
                                                        <div className="survey-container mt-4 p-3 border rounded bg-light">
                                                            <div className="d-flex justify-content-between align-items-center mb-3">
                                                                <h4>Encuesta de Satisfacción - {projectDetail?.nombre}</h4>

                                                                <Button
                                                                    variant="outline-primary"
                                                                    onClick={() => {
                                                                        setModoEdicion(false);
                                                                        setShowVoluntarySurvey(true);
                                                                    }}
                                                                >
                                                                    Realizar Encuesta
                                                                </Button>

                                                            </div>

                                                            {estadisticas && estadisticas.totalEncuestas > 0 && (
                                                                <div className="row mb-4">
                                                                    <div className="col-md-4">
                                                                        <div className="card text-center">
                                                                            <div className="card-body">
                                                                                <h6>Promedio General</h6>
                                                                                <h2 className="text-success">
                                                                                    {estadisticas.satisfaccionGeneral} / 5
                                                                                </h2>
                                                                                <small className="text-muted">
                                                                                    Basado en {estadisticas.totalEncuestas} respuesta{estadisticas.totalEncuestas !== 1 ? 's' : ''}
                                                                                </small>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            )}

                                                            <h5>Encuestas Realizadas</h5>
                                                            <div className="table-responsive">
                                                                <table className="table table-hover">
                                                                    <thead className="table-light">
                                                                        <tr>
                                                                            <th>Nombre</th>
                                                                            <th>Fecha</th>
                                                                            <th className="text-center">Promedio</th>
                                                                            <th className="text-center">Acción</th>
                                                                        </tr>
                                                                    </thead>
                                                                    <tbody>
                                                                        {listaEncuestas.map(enc => (
                                                                            <tr key={enc.id}>
                                                                                <td>
                                                                                    <strong>{enc.nombre}</strong>
                                                                                </td>
                                                                                <td>
                                                                                    {new Date(enc.createdAt).toLocaleDateString('es-ES', {
                                                                                        year: 'numeric',
                                                                                        month: 'long',
                                                                                        day: 'numeric',
                                                                                        hour: '2-digit',
                                                                                        minute: '2-digit'
                                                                                    })}
                                                                                </td>
                                                                                <td className="text-center">

                                                                                    {calcularPromedioEncuesta(enc)} / 5

                                                                                </td>
                                                                                <td className="text-center">
                                                                                    <div className="d-flex gap-2 justify-content-center">
                                                                                        <Button
                                                                                            variant="outline-warning"
                                                                                            size="sm"
                                                                                            title="Enviar a flujo de aprobación"
                                                                                            onClick={() => {
                                                                                                setEncuestaToApprove(enc);
                                                                                                setShowAprobacionEncuesta(true);
                                                                                            }}
                                                                                        >
                                                                                            <i className="bi bi-send-check me-1"></i>
                                                                                        </Button>
                                                                                        <Button
                                                                                            variant="outline-info"
                                                                                            size="sm"
                                                                                            onClick={() => handleVerDetalleEncuesta(enc)}
                                                                                        >
                                                                                            <i className="bi bi-eye me-1"></i>
                                                                                            Ver Detalle
                                                                                        </Button>
                                                                                    </div>
                                                                                </td>
                                                                            </tr>
                                                                        ))}
                                                                        {listaEncuestas.length === 0 && (
                                                                            <tr>
                                                                                <td colSpan="4" className="text-center text-muted py-4">
                                                                                    <i className="bi bi-inbox fs-1 d-block mb-2"></i>
                                                                                    No hay encuestas registradas aún para este proyecto
                                                                                </td>
                                                                            </tr>
                                                                        )}
                                                                    </tbody>
                                                                </table>
                                                            </div>
                                                        </div>
                                                    </Tab.Pane>

                                                    <Tab.Pane eventKey="historial">
                                                        <ProjectStatusHistory logs={logs} />
                                                    </Tab.Pane>

                                                    <Tab.Pane eventKey="controlCambio">
                                                        <div className="change-control-container mt-4 p-3 border rounded bg-light">
                                                            <div className="d-flex justify-content-between align-items-center mb-3">
                                                                <h4>Control de Cambios - {projectDetail?.nombre}</h4>
                                                                <Button
                                                                    variant="outline-primary"
                                                                    onClick={() => { setSelectedChange(null); setShowChangeModal(true); }}
                                                                >
                                                                    <i className="bi bi-plus-circle me-2"></i>Nueva Solicitud
                                                                </Button>
                                                            </div>

                                                            <Row className="mb-4">
                                                                <Col md={12}>
                                                                    <div className="p-3 border rounded bg-light d-flex align-items-center shadow-sm">
                                                                        <div className="me-4">
                                                                            <i className="bi bi-exclamation-triangle-fill text-warning fs-3"></i>
                                                                        </div>
                                                                        <div className="flex-grow-1">
                                                                            <small className="text-muted fw-bold text-uppercase d-block" style={{ fontSize: '0.7rem' }}>
                                                                                Total Desvío Acumulado (Aprobado)
                                                                            </small>
                                                                            <div className="d-flex gap-4">
                                                                                <div>
                                                                                    <span className="text-dark h5 mb-0">{totalesAprobados.tiempo}</span>
                                                                                    <span className="text-muted ms-1">días laborables</span>
                                                                                </div>
                                                                                <div className="border-start ps-4">
                                                                                    <span className="text-success h5 mb-0 font-monospace">
                                                                                        {formatCurrency(totalesAprobados.dolares)}
                                                                                    </span>
                                                                                    <span className="text-muted ms-1 small">USD adicionales</span>
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                        <div className="text-end">
                                                                            <Badge bg="info" className="p-2">
                                                                                {listaSolicitudes.filter(s => s.estado === 'Aprobado').length} Solicitudes Aprobadas
                                                                            </Badge>
                                                                        </div>
                                                                    </div>
                                                                </Col>
                                                            </Row>

                                                            {/* Resumen de Estados */}
                                                            <div className="row mb-4">
                                                                {[
                                                                    { label: 'Creados', count: stats.creado, color: 'secondary' },
                                                                    { label: 'En Revisión', count: stats.revision, color: 'info' },
                                                                    { label: 'Aprobados', count: stats.aprobado, color: 'success' },
                                                                    { label: 'No Aprobados', count: stats.noAprobado, color: 'danger' }
                                                                ].map((item, idx) => (
                                                                    <div className="col-md-3" key={idx}>
                                                                        <div className="card text-center border-0 shadow-sm">
                                                                            <div className="card-body">
                                                                                <h6 className="text-muted">{item.label}</h6>
                                                                                <h2 className={`text-${item.color}`}>{item.count}</h2>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </div>

                                                            <h5>Historial de Solicitudes</h5>
                                                            <div className="table-responsive">
                                                                <table className="table table-hover align-middle">
                                                                    <thead className="table-light">
                                                                        <tr>
                                                                            <th>Nombre</th>
                                                                            <th>Solicitante</th>
                                                                            <th>Fecha</th>
                                                                            <th>Impacto</th>
                                                                            <th>Estado</th>
                                                                            <th className="text-center">Acciones</th>
                                                                        </tr>
                                                                    </thead>
                                                                    <tbody>
                                                                        {listaSolicitudes.map(sol => (
                                                                            <tr key={sol.id}>
                                                                                <td>
                                                                                    {sol.nombre_cambio}
                                                                                </td>
                                                                                <td>{sol.nombre_solicitante}</td>
                                                                                <td>{moment(sol.fecha_solicitud).format('DD/MM/YYYY')}</td>
                                                                                <td>
                                                                                    <Badge variant={sol.impacto_proyecto === 'Alto' ? 'danger' : sol.impacto_proyecto === 'Mediano' ? 'warning' : 'info'}>
                                                                                        {sol.impacto_proyecto || 'N/A'}
                                                                                    </Badge>
                                                                                </td>
                                                                                <td>
                                                                                    <Badge pill variant={sol.estado === 'Aprobado' ? 'success' : sol.estado === 'No Aprobado' ? 'danger' : 'primary'}>
                                                                                        {sol.estado}
                                                                                    </Badge>
                                                                                </td>
                                                                                <td className="text-center">
                                                                                    <div className="d-flex gap-2 justify-content-center">
                                                                                        {/* Visualizar / Editar */}
                                                                                        <Button variant="outline-info" size="sm" onClick={() => { setSelectedChange(sol); setShowChangeModal(true); }}>
                                                                                            <i className="bi bi-eye"></i>
                                                                                        </Button>

                                                                                        <Button
                                                                                            variant="outline-warning"
                                                                                            size="sm"
                                                                                            title="Enviar a flujo de aprobación"
                                                                                            onClick={() => {
                                                                                                setCambioToApprove(sol);
                                                                                                setShowAprobacionCambio(true);
                                                                                            }}
                                                                                        >
                                                                                            <i className="bi bi-send-check"></i>
                                                                                        </Button>



                                                                                        {puede(PermProy.CONTROL_CAMBIO_GEST) && (
                                                                                            <DropdownButton
                                                                                                size="sm"
                                                                                                variant="outline-secondary"
                                                                                                title={<i className="bi bi-arrow-left-right"></i>}
                                                                                                onSelect={(nuevoEstado) => {
                                                                                                    dispatch(changeActions.updateStatus(sol.id, { ...sol, estado: nuevoEstado }, numericId));
                                                                                                }}
                                                                                            >
                                                                                                <Dropdown.Item eventKey="Creado">Creado</Dropdown.Item>
                                                                                                <Dropdown.Item eventKey="En Revisión">En Revisión</Dropdown.Item>
                                                                                                <Dropdown.Item eventKey="Aprobado">Aprobado</Dropdown.Item>
                                                                                                <Dropdown.Item eventKey="No Aprobado">No Aprobado</Dropdown.Item>
                                                                                            </DropdownButton>
                                                                                        )}


                                                                                        <Button
                                                                                            variant="outline-danger"
                                                                                            size="sm"
                                                                                            onClick={() => handleDownloadChangeControlPDF(sol)}
                                                                                        >
                                                                                            <i className="bi bi-file-earmark-pdf"></i>
                                                                                        </Button>
                                                                                    </div>
                                                                                </td>
                                                                            </tr>
                                                                        ))}
                                                                    </tbody>
                                                                </table>
                                                            </div>
                                                        </div>
                                                    </Tab.Pane>

                                                    <Tab.Pane eventKey="informe">
                                                        <div className="informe-container mt-4 p-4 border rounded bg-light">
                                                            <div className="d-flex justify-content-between align-items-center mb-4">
                                                                <div>
                                                                    <h4 className="mb-2">
                                                                        <i className="bi bi-file-earmark-text me-2"></i>
                                                                        Informes de Avance del Proyecto
                                                                    </h4>
                                                                    <p className="text-muted mb-0">
                                                                        {listaInformes && listaInformes.length > 0
                                                                            ? `${listaInformes.length} informe${listaInformes.length > 1 ? 's' : ''} registrado${listaInformes.length > 1 ? 's' : ''}`
                                                                            : 'No se han generado informes aún'
                                                                        }
                                                                    </p>
                                                                </div>
                                                                {puede(PermProy.INFORMES_GEST) && (
                                                                    <Button
                                                                        variant="primary"
                                                                        onClick={handleOpenInformeModal}
                                                                        className="d-flex align-items-center"
                                                                    >
                                                                        <i className="bi bi-plus-circle me-2"></i>
                                                                        Generar Nuevo Informe
                                                                    </Button>
                                                                )}
                                                            </div>

                                                            <InformeAvanceList
                                                                listaInformes={listaInformes || []}
                                                                onEdit={handleEditInforme}
                                                                onDelete={handleDeleteInforme}
                                                                onDownloadPDF={handleDownloadPDF}
                                                                onSolicitarAprobacion={(informe) => {
                                                                    setInformeToApprove(informe);
                                                                    setShowAprobacionInforme(true);
                                                                }}
                                                            />
                                                        </div>
                                                    </Tab.Pane>

                                                    <Tab.Pane eventKey="aprobaciones">
                                                        <AprobacionesList
                                                            proyectoId={numericId}
                                                            projectDetail={projectDetail}
                                                            usuario={usuario}
                                                            isAdmin={usuario?.rol === 'admin' || usuario?.es_super_admin}
                                                        />
                                                    </Tab.Pane>

                                                    <Tab.Pane eventKey="lecciones">
                                                        {puede(PermProy.LECCIONES_VER) && (
                                                            <LeccionesAprendidas
                                                                proyectoId={numericId}
                                                                lecciones={leccionesAprendidas}
                                                                puedeGestionar={puede(PermProy.LECCIONES_GEST)}
                                                                onChange={setLeccionesAprendidas}
                                                                projectDetail={projectDetail}
                                                            />
                                                        )}
                                                    </Tab.Pane>

                                                    <ChangeControlModal
                                                        show={showChangeModal}
                                                        onHide={() => setShowChangeModal(false)}
                                                        proyectoId={numericId}
                                                        data={selectedChange}
                                                        usuario={usuario}
                                                        projectDetail={projectDetail}
                                                        directorProyecto={directorProyecto}
                                                        //isAdmin={usuario?.rol === 'admin'}
                                                        isAdmin="admin"
                                                    />

                                                    <SurveyModal
                                                        show={showVoluntarySurvey}
                                                        onHide={() => {
                                                            setShowVoluntarySurvey(false);
                                                            setModoEdicion(false);
                                                        }}
                                                        proyectoId={numericId}
                                                        encuestaPrevia={modoEdicion ? encuestaActual : null}
                                                        nombreProyecto={nombreProyecto}
                                                        tipoProyecto="proyecto"
                                                    />

                                                    <SurveyViewModal
                                                        show={showDetailsModal}
                                                        onHide={() => setShowDetailsModal(false)}
                                                        encuesta={selectedEncuesta}
                                                    />

                                                    <SolicitarAprobacionModal
                                                        show={showAprobacionInforme}
                                                        onHide={() => {
                                                            setShowAprobacionInforme(false);
                                                            setInformeToApprove(null);
                                                        }}
                                                        proyectoId={numericId}
                                                        moduloTipo="INFORME_AVANCE"
                                                        referenciaId={informeToApprove?.id}
                                                        tituloDefault={
                                                            informeToApprove
                                                                ? `Aprobación de Informe de Avance: ${informeToApprove.nombre_persona || ''}`
                                                                : 'Aprobación de Informe de Avance'
                                                        }
                                                        snapshotData={informeToApprove}
                                                    />

                                                    <SolicitarAprobacionModal
                                                        show={showAprobacionCambio}
                                                        onHide={() => {
                                                            setShowAprobacionCambio(false);
                                                            setCambioToApprove(null);
                                                        }}
                                                        proyectoId={numericId}
                                                        moduloTipo="CONTROL_CAMBIO"
                                                        referenciaId={cambioToApprove?.id}
                                                        tituloDefault={
                                                            cambioToApprove
                                                                ? `Aprobación de Control de Cambio: ${cambioToApprove.nombre_cambio || ''}`
                                                                : 'Aprobación de Control de Cambio'
                                                        }
                                                        snapshotData={cambioToApprove}
                                                    />

                                                    <SolicitarAprobacionModal
                                                        show={showAprobacionEncuesta}
                                                        onHide={() => {
                                                            setShowAprobacionEncuesta(false);
                                                            setEncuestaToApprove(null);
                                                        }}
                                                        proyectoId={numericId}
                                                        moduloTipo="ENCUESTA_SATISFACCION"
                                                        referenciaId={encuestaToApprove?.id}
                                                        tituloDefault={
                                                            encuestaToApprove
                                                                ? `Aprobación de Encuesta de Satisfacción: ${encuestaToApprove.nombre || ''}`
                                                                : 'Aprobación de Encuesta de Satisfacción'
                                                        }
                                                        snapshotData={encuestaToApprove}
                                                    />

                                                    {/* Modal de Informe de Avance */}
                                                    <InformeAvanceModal
                                                        show={showInformeModal}
                                                        onHide={handleCloseInformeModal}
                                                        proyectoId={numericId}
                                                        projectDetail={projectDetail}
                                                        resumenEjecucion={resumenEjecucion}
                                                        resumenDesempeno={resumenDesempeno}
                                                        informeEditar={informeEditar}
                                                        estadisticas={estadisticas}
                                                        logs={logs}
                                                        riesgosList={riesgos}
                                                        leccionesAprendidas={leccionesAprendidas}
                                                        usuario={usuario}
                                                        iaConfig={iaConfig}
                                                        mostrarAsistenteIA={mostrarAsistenteIA}

                                                        listaSolicitudes={listaSolicitudes || []}
                                                        listaEncuestas={listaEncuestas || []}
                                                        alcanceEntregables={alcanceEntregables || []}
                                                        tiempoFechasCriticas={tiempoFechasCriticas || []}
                                                        costoEntregable={costoEntregable || []}
                                                        calidadMetricas={calidadMetricas || []}
                                                        todo={todo || []}

                                                        totalesAprobados={totalesAprobados}
                                                        presupuesto={presupuesto}
                                                        ganttSummary={ganttSummary}
                                                    />
                                                    {/* Modal de Invitación a la Encuesta */}
                                                    <Modal show={showInvitation} onHide={() => setShowInvitation(false)} centered>
                                                        <Modal.Header closeButton>
                                                            <Modal.Title>Encuesta de Satisfacción</Modal.Title>
                                                        </Modal.Header>
                                                        <Modal.Body>
                                                            <p>Este proyecto ha finalizado. ¿Te gustaría compartir tu experiencia con nosotros?
                                                                Tus respuestas nos ayudan a mejorar.</p>
                                                        </Modal.Body>
                                                        <Modal.Footer>
                                                            <Button variant="secondary" onClick={handleRejectInvitation}>
                                                                No, gracias
                                                            </Button>
                                                            <Button variant="primary" onClick={handleAcceptInvitation}>
                                                                Sí, responder encuesta
                                                            </Button>
                                                        </Modal.Footer>
                                                    </Modal>

                                                </Tab.Content>
                                            </Tab.Container>
                                        </div>
                                    )}



                                    {/* Boton Guardar Datos Generales*/}
                                    <div className="mt-5 pb-5"> {
                                        editMode && (
                                            <LoaderButton
                                                type="submit"
                                                className="btn-success btn-save"
                                                disabled={!validateForm()}
                                                onClick={handleSubmitDatosGenerales}
                                            >
                                                Guardar Cambios
                                            </LoaderButton>
                                        )
                                    }
                                    </div>
                                </Form>

                                </Tab.Pane>
                                <Tab.Pane eventKey="constitution">
                                    {/* Banner de Bloqueo / Estado de Aprobación */}
                                    {bloqueosPorModulo?.['CONSTITUCION']?.bloqueado && (
                                        <Alert variant={bloqueosPorModulo['CONSTITUCION'].estado === 'APROBADO_TOTAL' ? 'success' : 'warning'} className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4 shadow-sm">
                                            <div className="d-flex align-items-center">
                                                <i className={`bi ${bloqueosPorModulo['CONSTITUCION'].estado === 'APROBADO_TOTAL' ? 'bi-patch-check-fill text-success' : 'bi-lock-fill text-warning'} fs-3 me-3`}></i>
                                                <div>
                                                    <h6 className="mb-0 fw-bold">
                                                        {bloqueosPorModulo['CONSTITUCION'].estado === 'APROBADO_TOTAL'
                                                            ? 'Acta de Constitución Aprobada'
                                                            : 'Acta de Constitución en Flujo de Aprobación (Modo Lectura / Congelado)'}
                                                    </h6>
                                                    <small className="text-muted">
                                                        {bloqueosPorModulo['CONSTITUCION'].estado === 'APROBADO_TOTAL'
                                                            ? 'El documento fue aprobado por todos los firmantes y se encuentra protegido contra modificaciones.'
                                                            : 'La edición se encuentra deshabilitada mientras los aprobadores asignados emiten su Visto Bueno o Rechazo.'}
                                                    </small>
                                                </div>
                                            </div>
                                            <Button
                                                variant="outline-primary"
                                                size="sm"
                                                onClick={() => {
                                                    setActiveKey('general');
                                                    setActiveTabSummary('aprobaciones');
                                                }}
                                            >
                                                <i className="bi bi-eye me-1"></i>Ver en Pestaña Aprobaciones
                                            </Button>
                                        </Alert>
                                    )}

                                    <Form.Group>
                                        <Form.Check inline label="Pendiente Asignacion" checked={pendienteAsignacion} onChange={e => setPendienteAsignacion(e.target.checked)} disabled={!editMode || bloqueosPorModulo?.['CONSTITUCION']?.bloqueado} />
                                    </Form.Group>
                                    <Row>
                                        <Col>
                                            <Form.Group>
                                                <Form.Label>{esActividad ? "Director del Proyecto Personal" : esPrograma ? "Director del Programa" : "Director del Proyecto Equipo"}</Form.Label>
                                                <Form.Control type="text" value={directorProyecto} disabled />
                                            </Form.Group>
                                        </Col>
                                        <Col>
                                            <Form.Group>
                                                <Form.Label>{esActividad ? "Patrocinador del Proyecto Personal" : esPrograma ? "Patrocinador del Programa" : "Patrocinador del Proyecto Equipo"}</Form.Label>
                                                <Form.Control type="text" value={patrocinadorProyecto} disabled />
                                            </Form.Group>
                                        </Col>
                                    </Row>
                                    <Row>
                                        <Col>
                                            <Form.Group>
                                                <Form.Label>Documentacion Adjunta</Form.Label>
                                                <GoogleDocInputCheckerComponent link={documentacionAdjunta} setLink={setDocumentacionAdjunta} disabled={!editMode} />
                                            </Form.Group>
                                        </Col>
                                        {!esPrograma && (
                                            <Col>
                                                <Form.Group>
                                                    <Form.Label>Contrato</Form.Label>
                                                    <GoogleDocInputCheckerComponent link={contrato} setLink={setContrato} disabled={!editMode} />
                                                </Form.Group>
                                            </Col>
                                        )}
                                    </Row>
                                    <Row>
                                        <Col>
                                            <Form.Group>
                                                <Form.Label>Caso Negocio</Form.Label>
                                                <GoogleDocInputCheckerComponent link={casoNegocio} setLink={setCasoNegocio} disabled={!editMode} />
                                            </Form.Group>
                                        </Col>
                                        {!esPrograma && (
                                            <Col>
                                                <Form.Group>
                                                    <Form.Label>Enunciado trabajo</Form.Label>
                                                    <GoogleDocInputCheckerComponent link={enunciadoTrabajo} setLink={setEnunciadoTrabajo} disabled={!editMode} />
                                                </Form.Group>
                                            </Col>
                                        )}
                                    </Row>
                                    {/*<Form.Group controlId="portafolio">
                                        <Form.Label>Portafolio</Form.Label>
                                        <Form.Control
                                            disabled={!editMode}
                                            autoFocus
                                            autoComplete="off"
                                            type="text"
                                            value={portafolio}
                                            onChange={e => setPortafolio(e.target.value)}
                                        />
                                    </Form.Group>*/}
                                    {esPrograma ? (
                                        // Para programas: campo texto libre "Portafolio" (sin cambios)
                                        <Form.Group controlId="portafolio-programa">
                                            <Form.Label>Portafolio</Form.Label>
                                            <Form.Control
                                                disabled={!editMode}
                                                autoComplete="off"
                                                type="text"                       // este campo queda como texto libre
                                                value={portafolio ?? ''}
                                                onChange={e => setPortafolio(e.target.value)}
                                            />
                                        </Form.Group>
                                    ) : (
                                        // Para proyectos P y A: combobox de programas
                                        <Form.Group controlId="programa">
                                            <Form.Label>Programa</Form.Label>
                                            <Form.Control
                                                as="select"
                                                disabled={!editMode}
                                                value={programaId ?? ''}
                                                onChange={e => {
                                                    const id = e.target.value ? Number(e.target.value) : null;
                                                    setProgramaId(id);
                                                    const nombrePrograma = id
                                                        ? (programasLista || []).find(p => p.id === id)?.nombre ?? ''
                                                        : '';
                                                    setPrograma(nombrePrograma);
                                                }}
                                            >
                                                <option value="">— Sin programa —</option>
                                                {(programasLista || []).map(p => (
                                                    <option key={p.id} value={p.id}>
                                                        {p.nombre}
                                                        {p.Empresa?.nombre ? ` (${p.Empresa.nombre})` : ''}
                                                    </option>
                                                ))}
                                            </Form.Control>
                                            {/* Indicador visual del programa actual si ya tiene uno asignado */}
                                            {!editMode && programaId && (
                                                <Form.Text className="text-muted">
                                                    <i className="bi bi-diagram-3 me-1" />
                                                    Este proyecto forma parte de un programa.
                                                </Form.Text>
                                            )}
                                            {editMode && programaId && (
                                                <Form.Text className="text-muted">
                                                    Al guardar, el proyecto quedará asignado al programa seleccionado.
                                                    Para desvincularlo seleccioná "— Sin programa —".
                                                </Form.Text>
                                            )}
                                        </Form.Group>
                                    )}
                                    <h2
                                        onClick={() => setOpenPrimeraParte(!openPrimeraParte)}
                                        aria-controls="primera-parte-expand"
                                        aria-expanded={openPrimeraParte}
                                    >Información Previa <span className={`bi ${openPrimeraParte ? "bi-chevron-up" : "bi-chevron-down"} pull-end`}></span></h2>
                                    <Collapse in={openPrimeraParte} >
                                        <div>
                                            <Form.Group controlId="justificacion">
                                                <Form.Label>{esActividad ? "Justificación del Proyecto Personal" : esPrograma ? "Justificación del Programa" : "Justificación del Proyecto Equipo"}</Form.Label>
                                                <Form.Control
                                                    disabled={!editMode}
                                                    autoFocus
                                                    autoComplete="off"
                                                    type="text"
                                                    as="textarea"
                                                    value={justificacion}
                                                    onChange={e => setJustificacion(e.target.value)}
                                                />
                                            </Form.Group>
                                            <Form.Group controlId="descripcion">
                                                <Form.Label>{esActividad ? "Descripción del Proyecto Personal" : esPrograma ? "Descripción del Programa" : "Descripción del Proyecto Equipo"}</Form.Label>
                                                <Form.Control
                                                    disabled={!editMode}
                                                    autoFocus
                                                    autoComplete="off"
                                                    as="textarea"
                                                    type="text"
                                                    value={descripcion}
                                                    onChange={e => setDescripcion(e.target.value)}
                                                />
                                            </Form.Group>
                                            {!esPrograma && (
                                                <Form.Group controlId="analisisViabilidad">
                                                    <Form.Label>Análisis previo de viabilidad / Caso de Negocio / Criterios de negocio</Form.Label>
                                                    <Form.Control
                                                        disabled={!editMode}
                                                        autoFocus
                                                        autoComplete="off"
                                                        type="text"
                                                        as="textarea"
                                                        value={analisisViabilidad}
                                                        onChange={e => setAnalisisViabilidad(e.target.value)}
                                                    />
                                                </Form.Group>
                                            )}
                                        </div>
                                    </Collapse>
                                    <h2
                                        onClick={() => setOpenSegundaParte(!openSegundaParte)}
                                        aria-controls="segunda-parte-expand"
                                        aria-expanded={openSegundaParte}
                                    >{esActividad ? "Objetivos de la Actividad" : esPrograma ? "Objetivos del Programa" : "Objetivos del Proyecto"} <span className={`bi ${openSegundaParte ? "bi-chevron-up" : "bi-chevron-down"} pull-end`}></span></h2>
                                    <Collapse in={openSegundaParte} >
                                        <div>
                                            <Row>
                                                <Col>
                                                    <Form.Group controlId="objetivoDescripcion">
                                                        <Form.Label>Objetivos {esActividad ? "del Proyecto Personal" : esPrograma ? "del Programa" : "del Proyecto Equipo"} y CPD (Costo, Plazo y Desempeño) – De alto Nivel</Form.Label>
                                                        <Form.Control
                                                            disabled={!editMode}
                                                            autoFocus
                                                            autoComplete="off"
                                                            type="text"
                                                            as="textarea"
                                                            value={objetivoDescripcion}
                                                            onChange={e => setObjetivoDescripcion(e.target.value)}
                                                        />
                                                    </Form.Group>
                                                </Col>
                                            </Row>
                                            {/*<Row>
                                                <Col>
                                                    <Form.Group controlId="objetivoCosto">
                                                        <Form.Label>Costo</Form.Label>
                                                        <InputGroup>
                                                            <InputGroup.Prepend>
                                                                <InputGroup.Text><strong>$</strong></InputGroup.Text>
                                                            </InputGroup.Prepend>
                                                            <Form.Control
                                                                disabled={!editMode}
                                                                autoFocus
                                                                autoComplete="off"
                                                                type="text"
                                                                value={objetivoCosto}
                                                                onChange={e => regexValidator(e, /^\d+(\.\d{0,2})?$/g, setObjetivoCosto)}
                                                            />
                                                        </InputGroup>
                                                    </Form.Group>
                                                </Col>
                                                <Col>
                                                    <Form.Group controlId="objetivoPlazo">
                                                        <Form.Label>Plazo</Form.Label>
                                                        <InputGroup>
                                                            <InputGroup.Prepend>
                                                                <InputGroup.Text><i className="bi bi-calendar"></i></InputGroup.Text>
                                                            </InputGroup.Prepend>
                                                            <Form.Control
                                                                disabled={!editMode}
                                                                autoFocus autoComplete="off" type="text"
                                                                value={objetivoPlazo}
                                                                onChange={e => regexValidator(e, /^\d+$/g, setObjetivoPlazo)}
                                                            />
                                                            <DropdownButton
                                                                disabled={!editMode}
                                                                variant="outline-secondary"
                                                                title={getPlazoPeriodoTitle()}
                                                                id="input-dropdown-button"
                                                                onSelect={(e) => {
                                                                    setPlazoPeriodo(e)

                                                                }}   
                                                            >
                                                                {values.map( val => (
                                                                    <Dropdown.Item eventKey={val.clave}>{val.valor}</Dropdown.Item>
                                                                ))}
                                                            </DropdownButton>
                                                        </InputGroup>
                                                    </Form.Group>
                                                </Col>
                                                <Col>
                                                    <Form.Group controlId="objetivoDesempeno">
                                                        <Form.Label>Desempeño</Form.Label>
                                                        <InputGroup>
                                                            <InputGroup.Prepend>
                                                                <InputGroup.Text><strong>%</strong></InputGroup.Text>
                                                            </InputGroup.Prepend>
                                                            <Form.Control
                                                                disabled={!editMode}
                                                                autoFocus
                                                                autoComplete="off"
                                                                type="text"
                                                                value={objetivoDesempeno}
                                                                onChange={e => regexValidator(e, /^\d+(\.\d{0,2})?$/g, setObjetivoDesempeno)}
                                                            />
                                                        </InputGroup>
                                                    </Form.Group>
                                                </Col>
                                            </Row>*/}
                                        </div>
                                    </Collapse>
                                    <h2
                                        onClick={() => setOpenQuintaParte(!openQuintaParte)}
                                        aria-controls="quinta-parte-expand"
                                        aria-expanded={openQuintaParte}
                                    >Alcance {esPrograma && "General"} <span className={`bi ${openQuintaParte ? "bi-chevron-up" : "bi-chevron-down"} pull-end`}></span></h2>
                                    <Collapse in={openQuintaParte} >
                                        <div>
                                            <Form.Group controlId="recursosRequeridos">
                                                <Form.Label>Recuros Requeridos {esPrograma && "General"}</Form.Label>
                                                <Form.Control
                                                    disabled={!editMode}
                                                    autoFocus
                                                    autoComplete="off"
                                                    type="text"
                                                    as="textarea"
                                                    value={recursosRequeridos}
                                                    onChange={e => setRecursosRequeridos(e.target.value)}
                                                />
                                            </Form.Group>
                                            <Form.Group controlId="supuestos">
                                                <Form.Label>Supuestos {esPrograma && "General"}</Form.Label>
                                                <Form.Control
                                                    disabled={!editMode}
                                                    autoFocus
                                                    autoComplete="off"
                                                    as="textarea"
                                                    type="text"
                                                    value={supuestos}
                                                    onChange={e => setSupuestos(e.target.value)}
                                                />
                                            </Form.Group>
                                            <Form.Group controlId="restricciones">
                                                <Form.Label>Restricciones {esPrograma && "General"}</Form.Label>
                                                <Form.Control
                                                    disabled={!editMode}
                                                    autoFocus
                                                    autoComplete="off"
                                                    type="text"
                                                    as="textarea"
                                                    value={restricciones}
                                                    onChange={e => setRestricciones(e.target.value)}
                                                />
                                            </Form.Group>
                                        </div>
                                    </Collapse>
                                    <h2
                                        onClick={() => setOpenSextaParte(!openSextaParte)}
                                        aria-controls="quinta-parte-expand"
                                        aria-expanded={openSextaParte}
                                    >Nivel De Autoridad Y Decisión Del Director De {esActividad ? "Proyecto Personal" : esPrograma ? "Programa" : "Proyecto Equipo"}

                                        <span className={`bi ${openSextaParte ? "bi-chevron-up" : "bi-chevron-down"} pull-end`}></span></h2>
                                    <Collapse in={openSextaParte} >
                                        <div>
                                            <Row>
                                                <Col>
                                                    <Form.Group controlId="maxDesviacionPresupuesto">
                                                        <Form.Label>Máxima Desviación sobre Presupuesto</Form.Label>
                                                        <InputGroup>
                                                            <InputGroup.Prepend>
                                                                <InputGroup.Text><strong>$</strong></InputGroup.Text>
                                                            </InputGroup.Prepend>
                                                            <Form.Control
                                                                disabled={!editMode}
                                                                autoFocus
                                                                autoComplete="off"
                                                                type="text"
                                                                value={maxDesvioPresupuesto}
                                                                onChange={e => regexValidator(e, /^\d+(\.\d{0,2})?$/g, setMaxDesvioPresupuesto)}
                                                            />
                                                        </InputGroup>
                                                    </Form.Group>
                                                </Col>
                                                <Col>
                                                    <Form.Group controlId="maxDesviacionTiempo">
                                                        <Form.Label>Máxima Desviacón sobre Tiempo</Form.Label>
                                                        <InputGroup>
                                                            <InputGroup.Prepend>
                                                                <InputGroup.Text><i className="bi bi-calendar"></i></InputGroup.Text>
                                                            </InputGroup.Prepend>
                                                            <Form.Control
                                                                disabled={!editMode}
                                                                autoFocus autoComplete="off" type="text"
                                                                value={maxDesvioTiempo}
                                                                onChange={e => regexValidator(e, /^\d+$/g, setMaxDesvioTiempo)}
                                                            />
                                                            <DropdownButton
                                                                disabled={!editMode}
                                                                variant="outline-secondary"
                                                                title={getDesviacionPeriodoTitle()}
                                                                id="input-dropdown-button"
                                                                onSelect={(e) => {
                                                                    setMaxDesviacionPeriodo(e)

                                                                }}
                                                            >
                                                                {values.map(val => (
                                                                    <Dropdown.Item key={val.clave} eventKey={val.clave}>{val.valor}</Dropdown.Item>
                                                                ))}
                                                            </DropdownButton>
                                                        </InputGroup>
                                                    </Form.Group>
                                                </Col>
                                                <Col style={{ flexDirection: 'column' }} className="d-flex align-items-start justify-content-center">
                                                    <Form.Group controlId="autorizadoFirmasExternas">
                                                        <Form.Check disabled={!editMode} inline type="checkbox" label="Autorizado para firmas externos al proyecto"
                                                            onChange={e => setAutorizadoFirmasExternas(e.target.checked)} checked={autorizadoFirmasExternas}></Form.Check>
                                                    </Form.Group>
                                                    <Form.Group controlId="objetivoDesempeno">
                                                        <Form.Check disabled={!editMode} inline type="checkbox" label="Autoridad Control de Cambios"
                                                            onChange={e => setAutoridadControlCambios(e.target.checked)} checked={autoridadControlCambios}></Form.Check>
                                                    </Form.Group>
                                                </Col>
                                            </Row>
                                            <Row>
                                                <Col>
                                                    <Form.Group controlId="tareasFunciones">
                                                        <Form.Label>Tareas y Funciones</Form.Label>
                                                        <Form.Control
                                                            disabled={!editMode}
                                                            autoFocus
                                                            autoComplete="off"
                                                            type="text"
                                                            as="textarea"
                                                            value={tareasFunciones}
                                                            onChange={e => setTareasFunciones(e.target.value)}
                                                        />
                                                    </Form.Group>
                                                </Col>
                                            </Row>
                                            <Row>
                                                {/*<Col>
                                                    <Form.Group controlId="tiposInform">
                                                        <Form.Label>Tipos de Informe</Form.Label>
                                                        <Form.Control
                                                            multiple
                                                            autoFocus
                                                            as="select"
                                                            disabled={!editMode}
                                                            value={tiposInformes}
                                                            onChange={handleMultipleTipoInforme}
                                                        >
                                                            <option value="1">Comienzo de Proyecto</option>
                                                            <option value="2">Reuniones Semanales</option>
                                                            <option value="4">Reuniones Mensuales</option>
                                                            <option value="8">Reuniones Trimestrales</option>
                                                            <option value="16">Cuando Ocurran Eventos Importantes</option>
                                                            <option value="32">Conclusion del proyecto</option>
                                                        </Form.Control>
                                                    </Form.Group>
                                                </Col>*/}
                                                <Col>
                                                    <Row>
                                                        <Col>
                                                            <Form.Group controlId="incentivo">
                                                                <Form.Label>Incentivo</Form.Label>
                                                                <Form.Control
                                                                    disabled={!editMode}
                                                                    autoFocus
                                                                    autoComplete="off"
                                                                    type="text"
                                                                    as="textarea"
                                                                    value={incentivo}
                                                                    onChange={e => setIncentivo(e.target.value)}
                                                                />
                                                            </Form.Group>
                                                        </Col>
                                                    </Row>
                                                    <Row>
                                                        {/*<Col className="h-100">
                                                            <Form.Group controlId="objetivoDesempeno">
                                                                <Form.Check disabled={!editMode} inline type="checkbox" label="Autoridad Control de Cambios"
                                                                    value={autoridadControlCambios} onChange={e => setAutoridadControlCambios(e.target.checked)} checked={autoridadControlCambios}></Form.Check>
                                                            </Form.Group>
                                                        </Col>*/}
                                                    </Row>
                                                </Col>
                                            </Row>
                                        </div>
                                    </Collapse>

                                    {/* Boton Guardar*/}
                                    <div className="mt-5 pb-5">
                                        {
                                            editMode && !bloqueosPorModulo?.['CONSTITUCION']?.bloqueado && (
                                                <LoaderButton
                                                    type="submit"
                                                    className="btn-success btn-save"
                                                    disabled={!validateForm()}
                                                    onClick={handleSubmit}
                                                >
                                                    Guardar Cambios
                                                </LoaderButton>
                                            )
                                        }
                                    </div>

                                </Tab.Pane>
                                <Tab.Pane eventKey="Matriz-Interesados">
                                    <ViewInteresados
                                        interesados={interesado}
                                        projectId={numericId}
                                        puedeEnviarCorreoInteresados={puede(PermProy.INTERESADOS_GEST)}
                                        toDo={todo}
                                        markAsDoneCallback={(id, closeDate, observacion) => doneTask(id, closeDate, observacion)}
                                        cerrado={cerrado}
                                        esPrograma={esPrograma}
                                    />
                                </Tab.Pane>
                                <Tab.Pane eventKey="Crear-Interesado">
                                    <CreateInteresados
                                        onNavigate={setActiveKey}
                                        setInteresado={setInteresado}
                                        nombreinteresado={interesado}
                                        esPrograma={esPrograma}
                                        usuariosAsignados={usuariosAsignados}
                                    />
                                </Tab.Pane>
                                <Tab.Pane eventKey="horas">
                                    <HorasPersonas
                                        proyectoIds={esPrograma ? [] : [numericId]}
                                        programaId={esPrograma ? numericId : null}
                                        titulo={esPrograma ? 'Horas registradas en el programa (por proyecto)' : 'Horas registradas de los interesados'}
                                    />
                                </Tab.Pane>
                                <Tab.Pane eventKey="to-do">
                                    <div className="to-do-container border rounded p-4 bg-white shadow-sm">
                                        <div className="d-flex justify-content-between align-items-center mb-4">
                                            <h4 className="m-0 fw-bold">
                                                <i className="bi bi-check2-square me-2"></i>
                                                Gestión de tareas
                                            </h4>
                                        </div>
                                        {/* 🔽 Combobox filtros antes del TodoList */}
                                        <div className="d-flex flex-wrap align-items-center mb-4" style={{ gap: '10px' }}>
                                            <strong>Filtrar Tareas</strong>
                                            <select value={taskFilter} onChange={handleFilterChange} className="dropdown-toggle btn btn-outline-primary" title="Estado">
                                                <option value="false">Abiertas</option>
                                                <option value="true">Cerradas</option>
                                                <option value="null">Todas</option>
                                            </select>
                                            <select value={taskTipoFilter} onChange={handleTipoFilterChange} className="dropdown-toggle btn btn-outline-primary" title="Tipo">
                                                <option value="">Todos los tipos</option>
                                                {TIPOS_TODO.map((item) => (
                                                    <option key={item.value} value={item.value}>{item.label}</option>
                                                ))}
                                            </select>
                                            <select value={taskInteresadoFilter} onChange={handleInteresadoFilterChange} className="dropdown-toggle btn btn-outline-primary" title="Interesado">
                                                <option value="">Todos los interesados</option>
                                                {(interesado || []).map((item) => (
                                                    <option key={item.id} value={item.id}>{item.nombre_interesado}</option>
                                                ))}
                                            </select>
                                            <select value={taskPrioridadFilter} onChange={handlePrioridadFilterChange} className="dropdown-toggle btn btn-outline-primary" title="Prioridad">
                                                <option value="">Todas las prioridades</option>
                                                <option value="L">Baja</option>
                                                <option value="M">Media</option>
                                                <option value="H">Alta</option>
                                            </select>
                                        </div>
                                        <TodoList
                                            toDo={todo}
                                            persona={persona}
                                            usuario={usuario}
                                            addTaskCallback={task => addTaskHandler(task)}
                                            interesado={interesado}
                                            markAsDoneCallback={(id, closeDate, observacion) => doneTask(id, closeDate, observacion)}
                                            updateHorasEstimadasCallback={(idTask, horasEstimadas) => dispatch(projectActions.updateToDoTaskEstimate(idTask, horasEstimadas))}
                                            updateTipoCallback={(idTask, tipo) => dispatch(projectActions.updateToDoTaskTipo(idTask, tipo, {
                                                done: taskFilter,
                                                tipo: taskTipoFilter,
                                                interesadoId: taskInteresadoFilter,
                                                prioridad: taskPrioridadFilter
                                            }))}
                                            cerrado={cerrado}
                                            ejecutado={ejecutado}
                                            onPerformanceChange={setDesempenoValue}
                                            proyectoId={numericId}
                                        />
                                    </div>
                                </Tab.Pane>
                                <Tab.Pane eventKey="project-management">
                                    {(tipoProyecto && tipoProyecto.toString() === TIPO_PROYECTO_AGIL) || (tipoProyecto && tipoProyecto.toString() === TIPO_PROYECTO_HIBRIDO)
                                        ? <Kanban interesados={interesado} cerrado={cerrado} ejecutado={ejecutado} onPerformanceChange={setDesempenoValue} projectId={numericId} usuario={usuario} />
                                        : <p>El tipo de proyecto no es apto para usar el Kanban</p>
                                    }
                                </Tab.Pane>
                                <Tab.Pane eventKey="Analisis-ambiental">
                                    {
                                        (analysisData && analysisData.length > 0) || (respuestaAnalisisAmbiental && respuestaAnalisisAmbiental.length > 0) ? (
                                            <ViewAnalisisAmbiental analysisData={analysisData} respuestaAnalisisAmbiental={respuestaAnalisisAmbiental} projectID={numericId} cerrado={cerrado} />
                                        ) : (
                                            <AnalisisAmbiental projectID={numericId} cerrado={cerrado} />
                                        )
                                    }

                                </Tab.Pane>

                                {/* --- programa --- */}
                                {esPrograma && (
                                    <Tab.Pane eventKey="proyectos-programa">
                                        <ProgramaProyectos
                                            programaId={projectId}
                                            programaNombre={projectDetail?.nombre || ''}
                                            cerrado={cerrado}
                                        />
                                    </Tab.Pane>
                                )}

                                {/* --- Alcance --- */}
                                <Tab.Pane eventKey="alcance">
                                    {esProyectoEquipoAgil ? (
                                        <p>El tipo de proyecto no es apto para usar el Alcance</p>
                                    ) : (
                                        <>
                                            {esPrograma && puede(PermProy.PROGRAMA_PROYECTOS_VER) && (
                                                <Alert
                                                    variant="info"
                                                    className="d-flex flex-wrap justify-content-between align-items-center gap-2"
                                                >
                                                    <span>
                                                        <i className="bi bi-diagram-3 me-2" />
                                                        El alcance del programa se compone de sus proyectos. Puede
                                                        asignar un proyecto existente o crear uno nuevo desde aquí.
                                                    </span>
                                                    <div className="d-flex flex-wrap gap-2">
                                                        <AgregarProyectoProgramaBoton programaId={projectId} />
                                                        <Button
                                                            variant="outline-primary"
                                                            size="sm"
                                                            type="button"
                                                            onClick={() => setActiveKey('proyectos-programa')}
                                                        >
                                                            <i className="bi bi-box-arrow-in-right me-1" />
                                                            Ver proyectos del programa
                                                        </Button>
                                                    </div>
                                                </Alert>
                                            )}
                                            {!editMode && !cerrado && (
                                                <p>Debe hacer click en "Editar" situado en la parte superior derecha para crear o revisar interesados </p>
                                            )}
                                            {esPrograma && puede(PermProy.PROGRAMA_PROYECTOS_VER) ? (
                                                <AlcanceProgramaConsolidado
                                                    programaId={projectId}
                                                    ejecutado={ejecutado}
                                                    cerrado={cerrado}
                                                    onSummaryChange={setPorcentajeCompletado}
                                                    onPerformanceChange={setDesempenoValue}
                                                />
                                            ) : (
                                                <InputAlcanceList
                                                    alcanceEntregables={alcanceEntregables}
                                                    setAlcanceEntregables={setAlcanceEntregables}
                                                    editMode={editMode}
                                                    ejecutado={ejecutado}
                                                    cerrado={cerrado}
                                                    onSummaryChange={setPorcentajeCompletado}
                                                    esPrograma={esPrograma}
                                                    onPerformanceChange={setDesempenoValue}
                                                />
                                            )}
                                            <div className="mt-5 pb-5">
                                                {
                                                    editMode && !(esPrograma && puede(PermProy.PROGRAMA_PROYECTOS_VER)) && (
                                                        <LoaderButton
                                                            type="submit"
                                                            className="btn-success btn-save"
                                                            disabled={!validateForm()}
                                                            onClick={handleSubmit}
                                                        >
                                                            Guardar Cambios
                                                        </LoaderButton>
                                                    )
                                                }
                                            </div>
                                        </>
                                    )}
                                </Tab.Pane>

                                {/* --- Hitos --- */}
                                <Tab.Pane eventKey="hitos">
                                    {esProyectoEquipoAgil ? (
                                        <p>El tipo de proyecto no es apto para usar los Hitos</p>
                                    ) : (
                                        <>
                                            {!editMode && !cerrado && (
                                                <p>Debe hacer click en "Editar" situado en la parte superior derecha para crear o revisar hitos </p>
                                            )}
                                            <InputHitosList
                                                tiempoDuracion={tiempoDuracion}
                                                setTiempoDuracion={setTiempoDuracion}
                                                tiempoFechasCriticas={tiempoFechasCriticas}
                                                setTiempoFechasCriticas={setTiempoFechasCriticas}
                                                editMode={editMode}
                                                showDuration={showDuration}
                                                ejecutado={ejecutado}
                                                cerrado={cerrado}
                                                onSummaryChange={setPorcentajeCompletado}
                                                onPerformanceChange={setDesempenoValue}
                                            />
                                            <div className="mt-5 pb-5">
                                                {
                                                    editMode && (
                                                        <LoaderButton
                                                            type="submit"
                                                            className="btn-success btn-save"
                                                            disabled={!validateForm()}
                                                            onClick={handleSubmit}
                                                        >
                                                            Guardar Cambios
                                                        </LoaderButton>
                                                    )
                                                }
                                            </div>
                                        </>
                                    )}
                                </Tab.Pane>

                                {/* --- Costos --- */}
                                <Tab.Pane eventKey="costos">
                                    {esProyectoEquipoAgil ? (
                                        <p>El tipo de proyecto no es apto para usar los Costos</p>
                                    ) : (
                                        <>
                                            {!editMode && !cerrado && (
                                                <p>Debe hacer click en "Editar" situado en la parte superior derecha para crear o revisar costos </p>
                                            )}
                                            <InputCostosList
                                                costoEntregable={costoEntregable}
                                                setCostoEntregable={setCostoEntregable}
                                                costoReservaContingencia={costoReservaContingencia}
                                                setCostoReservaContingencia={setCostoReservaContingencia}
                                                costoReservaContingenciaReal={costoReservaContingenciaReal}
                                                setCostoReservaContingenciaReal={setCostoReservaContingenciaReal}
                                                costoReservaGestion={costoReservaGestion}
                                                setCostoReservaGestion={setCostoReservaGestion}
                                                costoReservaGestionReal={costoReservaGestionReal}
                                                setCostoReservaGestionReal={setCostoReservaGestionReal}
                                                presupuesto={presupuesto}
                                                editMode={editMode}
                                                regexValidator={regexValidator}
                                                ejecutado={ejecutado}
                                                cerrado={cerrado}
                                                onSummaryChange={setPorcentajeCompletado}
                                                onPerformanceChange={setDesempenoValue}
                                            />
                                            <div className="mt-5 pb-5">
                                                {
                                                    editMode && (
                                                        <LoaderButton
                                                            type="submit"
                                                            className="btn-success btn-save"
                                                            disabled={!validateForm()}
                                                            onClick={handleSubmit}
                                                        >
                                                            Guardar Cambios
                                                        </LoaderButton>
                                                    )
                                                }
                                            </div>
                                        </>
                                    )}
                                </Tab.Pane>

                                {/* --- Calidad --- */}
                                <Tab.Pane eventKey="calidad">
                                    {esProyectoEquipoAgil ? (
                                        <p>El tipo de proyecto no es apto para usar la Calidad</p>
                                    ) : (
                                        <>
                                            {!editMode && !cerrado && (
                                                <p>Debe hacer click en "Editar" situado en la parte superior derecha para crear o revisar calidad </p>
                                            )}
                                            <InputCalidadList
                                                costoEntregable={costoEntregable}
                                                calidadMetricas={calidadMetricas}
                                                setCalidadMetricas={setCalidadMetricas}
                                                editMode={editMode}
                                                ejecutado={ejecutado}
                                                cerrado={cerrado}
                                                onSummaryChange={setPorcentajeCompletado}
                                            />
                                            <div className="mt-5 pb-5">
                                                {
                                                    editMode && (
                                                        <LoaderButton
                                                            type="submit"
                                                            className="btn-success btn-save"
                                                            disabled={!validateForm()}
                                                            onClick={handleSubmit}
                                                        >
                                                            Guardar Cambios
                                                        </LoaderButton>
                                                    )
                                                }
                                            </div>
                                        </>
                                    )}
                                </Tab.Pane>

                                {/* --- Riesgos --- */}
                                <Tab.Pane eventKey="riesgos">
                                    {esProyectoEquipoAgil ? (
                                        <p>El tipo de proyecto no es apto para usar los Riesgos</p>
                                    ) : (
                                        <>
                                            {!editMode && !cerrado && (
                                                <p>Debe hacer click en "Editar" situado en la parte superior derecha para crear o revisar riesgos </p>
                                            )}
                                            <Form.Group controlId="riesgos-criticos">
                                                <InputRiesgosList
                                                    disabled={!editMode}
                                                    riesgosList={riesgos}
                                                    setRiesgosList={setRiesgos}
                                                    interesados={interesado}
                                                    ejecutado={ejecutado}
                                                    cerrado={cerrado}
                                                    onSummaryChange={setRiesgoPromedio}
                                                />
                                            </Form.Group>

                                            {/* Boton Guardar*/}
                                            <div className="mt-5 pb-5">
                                                {
                                                    editMode && (
                                                        <LoaderButton
                                                            type="submit"
                                                            className="btn-success btn-save"
                                                            disabled={!validateForm()}
                                                            onClick={handleSubmit}
                                                        >
                                                            Guardar Cambios
                                                        </LoaderButton>
                                                    )
                                                }
                                            </div>
                                        </>
                                    )}

                                </Tab.Pane>
                                <Tab.Pane eventKey="gantt">
                                    {esProyectoEquipoAgil ? (
                                        <p>El tipo de proyecto no es apto para usar el Gantt</p>
                                    ) : (tipoProyecto && tipoProyecto.toString() === TIPO_PROYECTO_PREDICTIVO) || (tipoProyecto && tipoProyecto.toString() === TIPO_PROYECTO_HIBRIDO)
                                        ? <GanttChart
                                            projectId={projectId}
                                            interesados={interesado}
                                            integrantes={usuariosAsignados}
                                            cerrado={cerrado}
                                            ejecutado={ejecutado}
                                            onSummaryChange={setPorcentajeCompletado}
                                            onPerformanceChange={setDesempenoValue}
                                            esPrograma={esPrograma}
                                            onGanttSummary={handleGanttSummary}
                                        />
                                        : <p>El tipo de proyecto no es apto para usar el Gantt</p>
                                    }

                                </Tab.Pane>
                                <Tab.Pane eventKey="pizarra">
                                    <Whiteboard key={projectId}
                                        projectId={projectId}
                                        cerrado={cerrado}
                                    />
                                </Tab.Pane>
                                {esProyectoScrum && (
                                    <Tab.Pane eventKey="scrum">
                                        <ScrumModule
                                            projectId={numericId}
                                            puedeGestionar={puede(PermProy.SCRUM_GEST)}
                                        />
                                    </Tab.Pane>
                                )}
                                {puede(PermProy.SCRUM_VER) && (
                                    <Tab.Pane eventKey="documentacion">
                                        <DocsPanel
                                            projectId={numericId}
                                            puedeGestionar={puede(PermProy.SCRUM_GEST)}
                                            esPredictivo={esProyectoPredictivo}
                                        />
                                    </Tab.Pane>
                                )}
                                <Tab.Pane eventKey="beneficios">
                                    {!editMode && !cerrado && (
                                        <p>Debe hacer click en "Editar" situado en la parte superior derecha para crear o revisar beneficios </p>
                                    )}
                                    <InputBeneficiosList
                                        beneficiosList={beneficios}
                                        setBeneficiosList={setBeneficios}
                                        editMode={editMode}
                                        ejecutado={ejecutado}
                                        cerrado={cerrado}
                                        interesados={interesado}
                                        onSummaryChange={setPorcentajeCompletado}
                                        onPerformanceChange={setDesempenoValue}
                                    />
                                    {/* Boton Guardar*/}
                                    <div className="mt-5 pb-5">
                                        {
                                            editMode && (
                                                <LoaderButton
                                                    type="submit"
                                                    className="btn-success btn-save"
                                                    disabled={!validateForm()}
                                                    onClick={handleSubmit}
                                                >
                                                    Guardar Cambios
                                                </LoaderButton>
                                            )
                                        }
                                    </div>
                                </Tab.Pane>
                            </Tab.Content>
                        </div>
                    </Tab.Container>

                    {/* Modal Configuración de Notificaciones */}
                    <NotificacionesConfigModal
                        show={showConfigNotificacionesModal}
                        onHide={() => setShowConfigNotificacionesModal(false)}
                        proyectoId={projectDetail?.id || numericId}
                    />

                    {/* Modal Solicitar Aprobación */}
                    <SolicitarAprobacionModal
                        show={showSolicitarAprobacionModal}
                        onHide={() => setShowSolicitarAprobacionModal(false)}
                        proyectoId={numericId}
                        moduloTipo={aprobacionModuloActual}
                        tituloDefault={
                            aprobacionModuloActual === 'CONSTITUCION'
                                ? `Aprobación de Acta de Constitución - ${projectDetail?.nombre || ''}`
                                : `Aprobación de ${aprobacionModuloActual} - ${projectDetail?.nombre || ''}`
                        }
                    />
                </>
            )}
        </div>
    )
}

const mapStateToProps = state => ({
    isLoading: selectors.getIsLoading(state),
    projectDetail: selectors.getProjectDetail(state),
    batchFrom: batchSelectors.getBatchParent(state),
    batchLoading: batchSelectors.getIsLoading(state),
    todo: selectors.getToDo(state),
    usuario: sessionSelectors.getUser(state),
    membershipNavMode: sessionSelectors.getMembershipNavMode(state),
    persona: personaSelectors.getPersona(state),
    analysisData: selectors.getAnalysisData(state),
    respuestaAnalisisAmbiental: selectors.getRespuestaAnalysisData(state),
    interesados: selectors.getInteresadosRequest(state),
    interesado: selectors.getInteresadoList(state),
    showNotification: selectors.getShowNotification(state),
    tipoProyectoList: tipoProyectoSelector.getTipoProyectoList(state),

    // --- NUEVAS LÍNEAS PARA LA ENCUESTA ---
    debeVerEncuesta: surveySelectors.getDebeVerEncuesta(state),
    listaEncuestas: surveySelectors.getListaEncuestas(state),
    estadisticas: surveySelectors.getEstadisticas(state),
    encuestaActual: surveySelectors.getEncuestaActual(state),
    surveyLoading: surveySelectors.getIsLoading(state),

    // --- Logs cambio de estados ---
    logs: logSelectors.getLogs(state),
    logsLoading: logSelectors.getIsLoading(state),

    // --- INFORME DE AVANCE ---
    informeAvance: informeSelectors.getInformeActual(state),
    listaInformes: informeSelectors.getListaInformes(state),
    informeLoading: informeSelectors.getIsLoading(state),

    // --- CONTROL DE CAMBIOS ---
    listaSolicitudes: changeSelectors.getSolicitudes(state),
    programasLista: programaSelectors.getProgramasLista(state),
    resumenAgregadoPrograma: programaSelectors.getResumenAgregado(state),

    userProjectPermisos: rolProyectoSelectors.getUserProjectPermisos(state),
    isLoadingUserRol: rolProyectoSelectors.getIsLoadingUserRol(state),
    usuariosAsignados: rolProyectoSelectors.getUsuariosAsignados(state),
    bloqueosPorModulo: aprobacionSelectors.getBloqueosPorModulo(state),
});

export default connect(mapStateToProps)(ProyectoDetail);

