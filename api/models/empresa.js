module.exports = (db, Sequelize) => {
  const Empresa = db.define('empresa', {
    tipo_identificacion: { type: Sequelize.STRING },
    identificacion: { type: Sequelize.STRING },
    nombre: { type: Sequelize.STRING },
    activo: { type: Sequelize.BOOLEAN },
    // Punto 15 (IA por empresa): permite al dueño deshabilitar el asistente de IA
    // para todos los usuarios de esta empresa, sin afectar al resto.
    ia_habilitada: {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: 'Habilita o deshabilita el asistente de IA para los usuarios de esta empresa',
    },
  }, {
    freezeTableName: true,
    tableName: 'empresa',
  });

  Empresa.associate = (models) => {
    const { Proyecto, Usuario } = models;

    Empresa.Proyecto = Empresa.hasMany(Proyecto, {
      as: 'Proyecto',
      foreignKey: 'empresa',
    });

    Empresa.Usuario = Empresa.hasMany(Usuario, {
      as: 'Usuario',
      foreignKey: 'empresa',
    });
  };

  return Empresa;
};
