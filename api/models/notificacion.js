module.exports = (db, Sequelize) => {
    const Notificacion = db.define('notificacion', {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        proyecto_id: {
            type: Sequelize.INTEGER,
            allowNull: false,
        },
        usuario_id: {
            type: Sequelize.INTEGER,
            allowNull: false,
        },
        titulo: {
            type: Sequelize.STRING,
            allowNull: false,
        },
        mensaje: {
            type: Sequelize.TEXT,
            allowNull: false,
        },
        fuente: {
            type: Sequelize.STRING,
            allowNull: false,
        },
        entidad_id: {
            type: Sequelize.STRING,
            allowNull: true,
        },
        fecha_evento: {
            type: Sequelize.STRING,
            allowNull: true,
        },
        ciclo: {
            type: Sequelize.STRING,
            allowNull: false,
        },
        leida: {
            type: Sequelize.BOOLEAN,
            defaultValue: false,
        },
        email_enviado: {
            type: Sequelize.BOOLEAN,
            defaultValue: false,
        },
    }, {
        tableName: 'notificacion',
        freezeTableName: true,
        timestamps: true,
        createdAt: 'creado_en',
        updatedAt: 'actualizado_en',
    });

    return Notificacion;
};
