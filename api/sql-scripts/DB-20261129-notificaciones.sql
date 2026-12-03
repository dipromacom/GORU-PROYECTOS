-- Notificaciones: configuración por proyecto/programa + bandeja por usuario.
-- Ejecutar manualmente en cada entorno (no hay sequelize.sync).

CREATE TABLE IF NOT EXISTS notificacion_config (
    id SERIAL PRIMARY KEY,
    proyecto_id INTEGER NOT NULL REFERENCES proyecto(id) ON DELETE CASCADE,
    activa BOOLEAN NOT NULL DEFAULT TRUE,
    frecuencia_horas INTEGER NOT NULL DEFAULT 24
        CHECK (frecuencia_horas IN (6, 12, 24, 48)),
    hora_envio VARCHAR(5) NOT NULL DEFAULT '08:00',
    destinatarios JSONB NOT NULL DEFAULT '[]'::jsonb,
    ultimo_envio TIMESTAMP,
    creado_por INTEGER,
    creado_en TIMESTAMP NOT NULL DEFAULT NOW(),
    actualizado_en TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS notificacion_config_proyecto_unique
    ON notificacion_config (proyecto_id);

CREATE TABLE IF NOT EXISTS notificacion (
    id BIGSERIAL PRIMARY KEY,
    proyecto_id INTEGER NOT NULL REFERENCES proyecto(id) ON DELETE CASCADE,
    usuario_id INTEGER NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
    titulo VARCHAR(200) NOT NULL,
    mensaje TEXT NOT NULL,
    fuente VARCHAR(40) NOT NULL,
    entidad_id VARCHAR(100),
    fecha_evento VARCHAR(10),
    ciclo VARCHAR(20) NOT NULL,
    leida BOOLEAN NOT NULL DEFAULT FALSE,
    email_enviado BOOLEAN NOT NULL DEFAULT FALSE,
    creado_en TIMESTAMP NOT NULL DEFAULT NOW(),
    actualizado_en TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS notificacion_usuario_leida_idx
    ON notificacion (usuario_id, leida, creado_en DESC);

CREATE UNIQUE INDEX IF NOT EXISTS notificacion_ciclo_unique
    ON notificacion (usuario_id, ciclo, fuente, entidad_id);
