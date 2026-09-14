module.exports = (db, Sequelize) => {
    const AprobacionFirmante = db.define('AprobacionFirmante', {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        solicitud_id: {
            type: Sequelize.INTEGER,
            allowNull: false,
            references: { model: 'solicitud_aprobacion', key: 'id' },
        },
        usuario_id: {
            type: Sequelize.INTEGER,
            allowNull: false,
            references: { model: 'usuario', key: 'id' },
        },
        estado_voto: {
            type: Sequelize.STRING(30),
            allowNull: false,
            defaultValue: 'PENDIENTE', // PENDIENTE, APROBADO, RECHAZADO
        },
        fecha_voto: {
            type: Sequelize.DATE,
            allowNull: true,
        },
        comentario: {
            type: Sequelize.TEXT,
            allowNull: true,
        },
    }, {
        freezeTableName: true,
        tableName: 'aprobacion_firmante',
        timestamps: true,
        underscored: true,
    });

    AprobacionFirmante.associate = (models) => {
        AprobacionFirmante.belongsTo(models.SolicitudAprobacion, { as: 'Solicitud', foreignKey: 'solicitud_id' });
        AprobacionFirmante.belongsTo(models.Usuario, { as: 'Usuario', foreignKey: 'usuario_id' });
    };

    return AprobacionFirmante;
};
