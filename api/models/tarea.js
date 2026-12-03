
const Proyecto = require('./proyecto')
const Interesados = require('./interesados')
module.exports = (db, Sequelize) => {
    const Tarea = db.define('tarea', {
        id: {
            type: Sequelize.UUID,
            primaryKey: true,
        },
        title: {
            type: Sequelize.STRING,
            allowNull: false,
        },
        description: {
            type: Sequelize.TEXT,
            allowNull: false
        },
        prioridad: {
            type: Sequelize.STRING,
        },
        tipo: {
            type: Sequelize.STRING,
            allowNull: true,
            defaultValue: 'GENERAL',
        },
        label: {
            type: Sequelize.STRING,
        },
        done: {
            type: Sequelize.BOOLEAN,
            defaultValue: false,
        },
        duedate: {
            type: Sequelize.DATE,
            allowNull: true
        },
        horas_estimadas: {
            type: Sequelize.DECIMAL(10, 2),
            allowNull: true,
        },
        closeDate: {
            type: Sequelize.DATE,
        },
        observacion: {
            type: Sequelize.TEXT,
            allowNull: true,
        },
        proyecto_id: {
            type: Sequelize.INTEGER,
            references: {
                model: Proyecto,
                key: 'id',
            },
        },
        interesado: {
            type: Sequelize.STRING,
            allowNull: true,
        },
        id_interesado: {
            type: Sequelize.INTEGER,
            references: {
                model: Interesados,
                key: 'id',
            }
        },
    }, {
        freezeTableName: true,
        tableName: 'tarea',
    });

    Tarea.associate = (models) => {
        Tarea.belongsTo(models.Proyecto, {
            as: 'Proyecto',
            foreignKey: 'proyecto_id'
        });
    };

    return Tarea;
}