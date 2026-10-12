/**
 * Modelo Sequelize para la tabla config_ia.
 * Tabla singleton (id = 1): configuración global del asistente de IA.
 *
 * Punto 15 — Configuración del dueño:
 *   - ia_habilitada: habilita/deshabilita el asistente de IA en toda la plataforma.
 *   - popup_nombre / popup_url: popup externo que abre el asistente (distinto de NOVA).
 */
module.exports = (db, Sequelize) => {
    const ConfigIa = db.define(
        'ConfigIa',
        {
            id: {
                type: Sequelize.INTEGER,
                primaryKey: true,
                defaultValue: 1,
            },
            ia_habilitada: {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: true,
                comment: 'Habilita o deshabilita el asistente de IA de forma global',
            },
            popup_nombre: {
                type: Sequelize.STRING,
                allowNull: true,
                comment: 'Nombre visible del asistente (p. ej. ESPRO, NOVA)',
            },
            popup_url: {
                type: Sequelize.TEXT,
                allowNull: true,
                comment: 'URL del popup externo que abre el asistente',
            },
            fecha_actualizacion: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            usuario_actualizacion_id: {
                type: Sequelize.INTEGER,
                allowNull: true,
            },
        },
        {
            freezeTableName: true,
            tableName: 'config_ia',
            timestamps: false,
        }
    );

    return ConfigIa;
};
