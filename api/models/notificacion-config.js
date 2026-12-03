module.exports = (db, Sequelize) => {
    const NotificacionConfig = db.define('notificacion_config', {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        proyecto_id: {
            type: Sequelize.INTEGER,
            allowNull: false,
        },
        activa: {
            type: Sequelize.BOOLEAN,
            defaultValue: true,
        },
        frecuencia_horas: {
            type: Sequelize.INTEGER,
            defaultValue: 24,
        },
        hora_envio: {
            type: Sequelize.STRING,
            defaultValue: '08:00',
        },
        destinatarios: {
            type: Sequelize.JSONB,
            defaultValue: [],
        },
        ultimo_envio: {
            type: Sequelize.DATE,
            allowNull: true,
        },
        creado_por: {
            type: Sequelize.INTEGER,
            allowNull: true,
        },
    }, {
        tableName: 'notificacion_config',
        freezeTableName: true,
        timestamps: true,
        createdAt: 'creado_en',
        updatedAt: 'actualizado_en',
    });

    return NotificacionConfig;
};
