import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Badge, Button, Col, Form, Modal, Row, Table } from "react-bootstrap";
import { toast } from "react-toastify";
import moment from "moment";
import { pdf } from "@react-pdf/renderer";
import {
    getLeccionesProyecto,
    postLeccionProyecto,
    putLeccionProyecto,
    deleteLeccionProyecto,
} from "../../api";
import SolicitarAprobacionModal from "../aprobaciones/SolicitarAprobacionModal";
import LeccionAprendidaPdf from "./LeccionAprendidaPdf";

export const CATEGORIAS_LECCION = ["Técnica", "Gestión", "Equipo", "Proceso", "Otra"];

export const TIPOS_LECCION = {
    positiva: { label: "Positiva", variant: "success" },
    negativa: { label: "Negativa", variant: "danger" },
    mejora: { label: "Mejora", variant: "info" },
};

/**
 * Normaliza cualquier representación almacenada (array | objeto legado | texto)
 * a un array de lecciones. Réplica en cliente de api/utils/leccion-aprendida-utils.js.
 */
export function normalizarLecciones(valor) {
    if (!valor) return [];

    let data = valor;
    if (typeof data === "string") {
        const texto = data.trim();
        if (!texto) return [];
        try {
            data = JSON.parse(texto);
        } catch (e) {
            return [{ id: "legacy", descripcion: data, titulo: data.slice(0, 80), categoria: "Otra", tipo: "mejora", fecha: null, autorNombre: "" }];
        }
    }

    const normalizarUna = (l) => {
        const src = l && typeof l === "object" ? l : {};
        return {
            id: src.id ? String(src.id) : `tmp_${Math.random().toString(36).slice(2, 8)}`,
            titulo: src.titulo || "",
            descripcion: src.descripcion || "",
            categoria: CATEGORIAS_LECCION.includes(src.categoria) ? src.categoria : "Otra",
            tipo: TIPOS_LECCION[src.tipo] ? src.tipo : "mejora",
            fecha: src.fecha || null,
            autorNombre: src.autorNombre || "",
            creadoEn: src.creadoEn || null,
        };
    };

    if (Array.isArray(data)) return data.map(normalizarUna);
    if (typeof data === "object") {
        return [normalizarUna({ descripcion: data.descripcion || data.texto || "", fecha: data.fecha || data.fechaCierre || null })];
    }
    return [];
}

/**
 * Convierte las lecciones a texto plano para informes / volcado de IA.
 */
export function formatLeccionesTexto(valor) {
    const lista = normalizarLecciones(valor);
    if (lista.length === 0) return "";
    return lista
        .map((l, i) => {
            const partes = [];
            partes.push(`${i + 1}. ${l.titulo || "(Sin título)"}`);
            if (l.categoria && l.categoria !== "Otra") partes.push(`Categoría: ${l.categoria}`);
            const t = TIPOS_LECCION[l.tipo];
            if (t) partes.push(`Tipo: ${t.label}`);
            if (l.fecha) partes.push(`Fecha: ${moment(l.fecha).format("DD/MM/YYYY")}`);
            if (l.autorNombre) partes.push(`Autor: ${l.autorNombre}`);
            let texto = partes.join(" · ");
            if (l.descripcion) texto += `\n${l.descripcion}`;
            return texto;
        })
        .join("\n\n");
}

const FORM_VACIO = () => ({
    titulo: "",
    descripcion: "",
    categoria: "Otra",
    tipo: "mejora",
    fecha: moment().format("YYYY-MM-DD"),
});

const PALABRA_CONFIRMACION = "ELIMINAR";

/**
 * Módulo de Lecciones Aprendidas (Punto 14).
 * Se muestra como una lista ordenada dentro de su propia sub pestaña,
 * disponible en proyectos y programas.
 *
 * @param {number|string} proyectoId
 * @param {*} lecciones          Valor inicial (JSONB del proyecto); se refresca vía API.
 * @param {boolean} puedeGestionar
 * @param {(lista: Array) => void} [onChange] Notifica la lista actualizada al padre.
 * @param {object} [projectDetail] Datos del proyecto para el PDF.
 */
function LeccionesAprendidas({ proyectoId, lecciones, puedeGestionar = true, onChange, projectDetail }) {
    const [items, setItems] = useState(() => normalizarLecciones(lecciones));
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(FORM_VACIO());
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleteConfirmText, setDeleteConfirmText] = useState("");
    const [leccionToApprove, setLeccionToApprove] = useState(null);

    const onChangeRef = useRef(onChange);
    useEffect(() => {
        onChangeRef.current = onChange;
    }, [onChange]);

    const sincronizarPadre = useCallback((lista) => {
        if (onChangeRef.current) onChangeRef.current(lista);
    }, []);

    // Carga desde la API al cambiar de proyecto.
    useEffect(() => {
        if (!proyectoId) return undefined;
        let activo = true;
        setLoading(true);
        (async () => {
            try {
                const res = await getLeccionesProyecto(proyectoId);
                if (activo && res.data && res.data.success) {
                    const lista = normalizarLecciones(res.data.data);
                    setItems(lista);
                    sincronizarPadre(lista);
                }
            } catch (e) {
                // Sin permiso de ver: conservar el valor que venga del proyecto.
            } finally {
                if (activo) setLoading(false);
            }
        })();
        return () => {
            activo = false;
        };
    }, [proyectoId, sincronizarPadre]);

    // Refresca cuando el proyecto cambia su campo lecciones_aprendidas (p. ej. carga inicial).
    useEffect(() => {
        setItems((prev) => {
            const normalizado = normalizarLecciones(lecciones);
            return normalizado.length > 0 ? normalizado : prev;
        });
    }, [lecciones]);

    const abrirNueva = () => {
        setEditingId(null);
        setForm(FORM_VACIO());
        setShowForm(true);
    };

    const abrirEditar = (leccion) => {
        setEditingId(leccion.id);
        setForm({
            titulo: leccion.titulo || "",
            descripcion: leccion.descripcion || "",
            categoria: leccion.categoria || "Otra",
            tipo: leccion.tipo || "mejora",
            fecha: leccion.fecha ? moment(leccion.fecha).format("YYYY-MM-DD") : moment().format("YYYY-MM-DD"),
        });
        setShowForm(true);
    };

    const guardar = async () => {
        if (!form.titulo.trim() && !form.descripcion.trim()) {
            toast.warn("Indique un título o una descripción.");
            return;
        }
        setSaving(true);
        try {
            const payload = {
                titulo: form.titulo.trim(),
                descripcion: form.descripcion.trim(),
                categoria: form.categoria,
                tipo: form.tipo,
                fecha: form.fecha || null,
            };
            const res = editingId
                ? await putLeccionProyecto(proyectoId, editingId, payload)
                : await postLeccionProyecto(proyectoId, payload);

            if (res.data && res.data.success) {
                const lista = normalizarLecciones(res.data.data.lecciones);
                setItems(lista);
                sincronizarPadre(lista);
                toast.success(editingId ? "Lección actualizada." : "Lección agregada.");
                setShowForm(false);
                setEditingId(null);
                setForm(FORM_VACIO());
            }
        } catch (e) {
            toast.error(
                e.response && e.response.data && e.response.data.message ? e.response.data.message : e.message
            );
        } finally {
            setSaving(false);
        }
    };

    const cerrarDelete = () => {
        setDeleteTarget(null);
        setDeleteConfirmText("");
    };

    const eliminar = async () => {
        if (!deleteTarget) return;
        if (deleteConfirmText !== PALABRA_CONFIRMACION) {
            toast.warn(`Escriba ${PALABRA_CONFIRMACION} para confirmar la eliminación.`);
            return;
        }
        setSaving(true);
        try {
            const res = await deleteLeccionProyecto(proyectoId, deleteTarget.id);
            if (res.data && res.data.success) {
                const lista = normalizarLecciones(res.data.data.lecciones);
                setItems(lista);
                sincronizarPadre(lista);
                toast.success("Lección eliminada.");
            }
        } catch (e) {
            toast.error(
                e.response && e.response.data && e.response.data.message ? e.response.data.message : e.message
            );
        } finally {
            setSaving(false);
            cerrarDelete();
        }
    };

    const handleDownloadPdf = async (leccion) => {
        try {
            const tipo = TIPOS_LECCION[leccion.tipo] || TIPOS_LECCION.mejora;
            const blob = await pdf(
                <LeccionAprendidaPdf
                    leccion={{ ...leccion, tipoLabel: tipo.label }}
                    proyecto={projectDetail}
                />
            ).toBlob();

            const nombre = (leccion.titulo || "leccion")
                .toString()
                .replace(/[^\w-]+/g, "_")
                .slice(0, 40);
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = `Leccion_Aprendida_${nombre}.pdf`;
            link.click();
            URL.revokeObjectURL(url);
        } catch (error) {
            console.error("Error al generar PDF de la lección:", error);
            toast.error("Hubo un error al generar el PDF de la lección.");
        }
    };

    const resumen = useMemo(() => {
        const porTipo = { positiva: 0, negativa: 0, mejora: 0 };
        items.forEach((l) => {
            if (porTipo[l.tipo] !== undefined) porTipo[l.tipo] += 1;
        });
        return { total: items.length, porTipo };
    }, [items]);

    return (
        <div className="lecciones-aprendidas-container mt-4 p-4 border rounded bg-light">
            <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                <div>
                    <h4 className="mb-2">
                        <i className="bi bi-journal-check me-2"></i>
                        Lecciones Aprendidas - {projectDetail?.nombre}
                    </h4>
                    <p className="text-muted mb-0">
                        Documente experiencias en cualquier momento del proyecto. Se reflejan en las estadísticas del programa.
                    </p>
                </div>
                {puedeGestionar && (
                    <Button variant="primary" className="d-flex align-items-center" onClick={abrirNueva}>
                        <i className="bi bi-plus-circle me-2" /> Agregar Lección
                    </Button>
                )}
            </div>

            <div className="mb-3">
                <Badge variant="secondary" className="mr-2">Total: {resumen.total}</Badge>
                <Badge variant="success" className="mr-2">Positivas: {resumen.porTipo.positiva}</Badge>
                <Badge variant="danger" className="mr-2">Negativas: {resumen.porTipo.negativa}</Badge>
                <Badge variant="info">Mejora: {resumen.porTipo.mejora}</Badge>
            </div>

            <div className="table-responsive">
                <Table striped bordered hover>
                    <thead className="table-light">
                        <tr>
                            <th>Lección</th>
                            <th className="text-center">Categoría</th>
                            <th className="text-center">Tipo</th>
                            <th className="text-center">Fecha</th>
                            <th className="text-center">Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((l) => {
                            const tipo = TIPOS_LECCION[l.tipo] || TIPOS_LECCION.mejora;
                            return (
                                <tr key={l.id}>
                                    <td>
                                        <strong>{l.titulo || "(Sin título)"}</strong>
                                        {l.descripcion && (
                                            <div className="text-muted small" style={{ whiteSpace: "pre-wrap" }}>
                                                {l.descripcion}
                                            </div>
                                        )}
                                        {l.autorNombre && (
                                            <small className="text-muted d-block">Autor: {l.autorNombre}</small>
                                        )}
                                    </td>
                                    <td className="text-center">
                                        <Badge variant="light" className="border text-dark">{l.categoria}</Badge>
                                    </td>
                                    <td className="text-center">
                                        <Badge variant={tipo.variant}>{tipo.label}</Badge>
                                    </td>
                                    <td className="text-center">
                                        {l.fecha ? moment(l.fecha).format("DD/MM/YYYY") : "—"}
                                    </td>
                                    <td className="text-center">
                                        <div className="d-flex gap-2 justify-content-center">
                                            {puedeGestionar && (
                                                <Button
                                                    variant="outline-warning"
                                                    size="sm"
                                                    className="text-dark"
                                                    title="Enviar a flujo de aprobación"
                                                    onClick={() => setLeccionToApprove(l)}
                                                >
                                                    <i className="bi bi-send-check me-1"></i>
                                                    Aprobar
                                                </Button>
                                            )}
                                            {puedeGestionar && (
                                                <Button
                                                    variant="outline-primary"
                                                    size="sm"
                                                    onClick={() => abrirEditar(l)}
                                                >
                                                    <i className="bi bi-pencil me-1"></i>
                                                    Editar
                                                </Button>
                                            )}
                                            <Button
                                                variant="outline-success"
                                                size="sm"
                                                onClick={() => handleDownloadPdf(l)}
                                            >
                                                <i className="bi bi-file-earmark-pdf me-1"></i>
                                                PDF
                                            </Button>
                                            {puedeGestionar && (
                                                <Button
                                                    variant="outline-danger"
                                                    size="sm"
                                                    onClick={() => { setDeleteTarget(l); setDeleteConfirmText(""); }}
                                                >
                                                    <i className="bi bi-trash me-1"></i>
                                                    Eliminar
                                                </Button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                        {!loading && items.length === 0 && (
                            <tr>
                                <td colSpan="5" className="text-center text-muted py-4">
                                    <i className="bi bi-inbox fs-1 d-block mb-2"></i>
                                    Aún no hay lecciones registradas para este proyecto
                                </td>
                            </tr>
                        )}
                        {loading && (
                            <tr>
                                <td colSpan="5" className="text-center text-muted py-4">Cargando lecciones…</td>
                            </tr>
                        )}
                    </tbody>
                </Table>
            </div>

            {/* Formulario (alta/edición) */}
            <Modal show={showForm} onHide={() => setShowForm(false)} centered size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>{editingId ? "Editar lección" : "Nueva lección aprendida"}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form>
                        <Form.Group>
                            <Form.Label>Título</Form.Label>
                            <Form.Control
                                value={form.titulo}
                                onChange={(e) => setForm((p) => ({ ...p, titulo: e.target.value }))}
                                placeholder="Resumen breve de la lección"
                            />
                        </Form.Group>
                        <Row>
                            <Col md={4}>
                                <Form.Group className="mt-3">
                                    <Form.Label>Categoría</Form.Label>
                                    <Form.Control
                                        as="select"
                                        value={form.categoria}
                                        onChange={(e) => setForm((p) => ({ ...p, categoria: e.target.value }))}
                                    >
                                        {CATEGORIAS_LECCION.map((c) => (
                                            <option key={c} value={c}>{c}</option>
                                        ))}
                                    </Form.Control>
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group className="mt-3">
                                    <Form.Label>Tipo</Form.Label>
                                    <Form.Control
                                        as="select"
                                        value={form.tipo}
                                        onChange={(e) => setForm((p) => ({ ...p, tipo: e.target.value }))}
                                    >
                                        <option value="positiva">Positiva</option>
                                        <option value="negativa">Negativa</option>
                                        <option value="mejora">Mejora</option>
                                    </Form.Control>
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group className="mt-3">
                                    <Form.Label>Fecha</Form.Label>
                                    <Form.Control
                                        type="date"
                                        value={form.fecha}
                                        onChange={(e) => setForm((p) => ({ ...p, fecha: e.target.value }))}
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                        <Form.Group className="mt-3">
                            <Form.Label>Descripción</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={5}
                                value={form.descripcion}
                                onChange={(e) => setForm((p) => ({ ...p, descripcion: e.target.value }))}
                                placeholder="Detalle de la experiencia, contexto e impacto…"
                            />
                        </Form.Group>
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowForm(false)} disabled={saving}>Cancelar</Button>
                    <Button variant="primary" onClick={guardar} disabled={saving}>
                        {saving ? "Guardando…" : "Guardar"}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Confirmación de borrado con doble validación */}
            <Modal show={!!deleteTarget} onHide={cerrarDelete} centered>
                <Modal.Header closeButton>
                    <Modal.Title>Eliminar lección</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <p className="text-danger fw-semibold">
                        <i className="bi bi-exclamation-triangle me-2" />
                        Esta acción no se puede deshacer.
                    </p>
                    <p>
                        ¿Está seguro que desea eliminar la lección{" "}
                        <strong>{deleteTarget?.titulo || "(Sin título)"}</strong>?
                    </p>
                    <Form.Group>
                        <Form.Label>
                            Escriba <strong>{PALABRA_CONFIRMACION}</strong> para confirmar:
                        </Form.Label>
                        <Form.Control
                            value={deleteConfirmText}
                            onChange={(e) => setDeleteConfirmText(e.target.value)}
                            placeholder={PALABRA_CONFIRMACION}
                        />
                    </Form.Group>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={cerrarDelete} disabled={saving}>Cancelar</Button>
                    <Button
                        variant="danger"
                        onClick={eliminar}
                        disabled={deleteConfirmText !== PALABRA_CONFIRMACION || saving}
                    >
                        {saving ? "Eliminando…" : "Eliminar"}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Enviar a flujo de aprobación */}
            <SolicitarAprobacionModal
                show={!!leccionToApprove}
                onHide={() => setLeccionToApprove(null)}
                proyectoId={proyectoId}
                moduloTipo="LECCION_APRENDIDA"
                referenciaId={leccionToApprove?.id}
                tituloDefault={
                    leccionToApprove
                        ? `Aprobación de Lección Aprendida: ${leccionToApprove.titulo || ''}`
                        : 'Aprobación de Lección Aprendida'
                }
                snapshotData={leccionToApprove}
            />
        </div>
    );
}

export default LeccionesAprendidas;
