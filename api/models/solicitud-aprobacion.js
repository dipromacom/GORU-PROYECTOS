module.exports = (db, Sequelize) => {
    const SolicitudAprobacion = db.define('SolicitudAprobacion', {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        proyecto_id: {
            type: Sequelize.INTEGER,
            allowNull: false,
            references: { model: 'proyecto', key: 'id' },
        },
        solicitante_id: {
            type: Sequelize.INTEGER,
            allowNull: false,
            references: { model: 'usuario', key: 'id' },
        },
        modulo_tipo: {
            type: Sequelize.STRING(50),
            allowNull: false,
        },
        referencia_id: {
            type: Sequelize.STRING(100),
            allowNull: true,
        },
        titulo: {
            type: Sequelize.STRING(255),
            allowNull: false,
        },
        descripcion: {
            type: Sequelize.TEXT,
            allowNull: true,
        },
        estado: {
            type: Sequelize.STRING(30),
            allowNull: false,
            defaultValue: 'EN_PROCESO', // EN_PROCESO, APROBADO_TOTAL, RECHAZADO_PARCIAL, RECHAZADO_TOTAL
        },
        snapshot_data: {
            type: Sequelize.JSONB,
            allowNull: true,
        },
    }, {
        freezeTableName: true,
        tableName: 'solicitud_aprobacion',
        timestamps: true,
        underscored: true,
    });

    SolicitudAprobacion.associate = (models) => {
        SolicitudAprobacion.belongsTo(models.Proyecto, { as: 'Proyecto', foreignKey: 'proyecto_id' });
        SolicitudAprobacion.belongsTo(models.Usuario, { as: 'Solicitante', foreignKey: 'solicitante_id' });
        SolicitudAprobacion.hasMany(models.AprobacionFirmante, { as: 'Firmantes', foreignKey: 'solicitud_id' });
    };

    return SolicitudAprobacion;
};
