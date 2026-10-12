-- ============================================================================
-- Punto 15 (Fase 6): Configuración global del asistente de IA.
-- Tabla singleton (id = 1). Requerida por api/models/config-ia.js y
-- api/utils/config-ia-utils.js (config_ia).
-- NOTA: La fecha límite de habilitación de usuarios (Punto 23) reutiliza la
-- columna existente usuario.fecha_limite_licencia; NO requiere cambios de esquema.
-- ============================================================================

CREATE TABLE IF NOT EXISTS config_ia (
    id INTEGER PRIMARY KEY DEFAULT 1,
    ia_habilitada BOOLEAN NOT NULL DEFAULT TRUE,
    popup_nombre VARCHAR(120),
    popup_url TEXT,
    fecha_actualizacion TIMESTAMP,
    usuario_actualizacion_id INTEGER,
    CONSTRAINT config_ia_singleton CHECK (id = 1)
);

INSERT INTO config_ia (id, ia_habilitada, popup_nombre, popup_url, fecha_actualizacion)
VALUES (1, TRUE, 'Asistente IA', '', NOW())
ON CONFLICT (id) DO NOTHING;
