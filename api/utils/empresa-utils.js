const { Op, fn, col, where: sequelizeWhere } = require('sequelize');
const { Empresa } = require('../models/index');

const cleanString = (value) => (typeof value === 'string' ? value.trim() : value);

/**
 * Interpreta un booleano tolerando strings ('true'/'false'/'1'/'0').
 * Devuelve `undefined` si el valor no fue enviado (para no pisar el actual).
 */
const parseIaHabilitada = (value) => {
  if (value === undefined) return undefined;
  if (value === null || value === '') return true;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const v = value.trim().toLowerCase();
    return v === 'true' || v === '1' || v === 'si' || v === 'sí';
  }
  return Boolean(value);
};

const getIaFlagFromData = (data) =>
  parseIaHabilitada(
    data.ia_habilitada !== undefined ? data.ia_habilitada : data.iaHabilitada
  );

const getAllEmpresa = async () => {
  const items = await Empresa.findAll();
  return items;
};

const getActiveEmpresa = async () => {
  const items = await Empresa.findAll({
    where: {
      activo: true,
    },
  });
  return items;
};

const getEmpresaById = async (id) => {
  const item = await Empresa.findOne({
    where: {
      id,
    },
  });

  return item;
};

const existsEmpresaNombreCaseInsensitive = async (nombre, excludeId = null) => {
  if (!nombre) return false;
  const conditions = [sequelizeWhere(fn('lower', fn('btrim', col('nombre'))), nombre.trim().toLowerCase())];

  if (excludeId !== null) {
    conditions.push({ id: { [Op.ne]: excludeId } });
  }

  const count = await Empresa.count({ where: { [Op.and]: conditions } });
  return count > 0;
};

const createEmpresa = async (data) => {
  const { tipoIdentificacion, identificacion, nombre } = data;
  const iaHabilitada = getIaFlagFromData(data);

  const empresa = await Empresa.create({
    tipo_identificacion: cleanString(tipoIdentificacion) || null,
    identificacion: cleanString(identificacion) || null,
    nombre: nombre.trim(),
    fecha_creacion: null,
    activo: true,
    ia_habilitada: iaHabilitada === undefined ? true : iaHabilitada,
  });

  return empresa;
};

const updateEmpresa = async (id, data) => {
  const { tipoIdentificacion, identificacion, nombre, activo } = data;
  const empresa = await Empresa.findByPk(id);
  if (!empresa) return null;
  const iaHabilitada = getIaFlagFromData(data);

  await empresa.update({
    tipo_identificacion: tipoIdentificacion !== undefined ? cleanString(tipoIdentificacion) : empresa.tipo_identificacion,
    identificacion: identificacion !== undefined ? cleanString(identificacion) : empresa.identificacion,
    nombre: nombre !== undefined ? nombre.trim() : empresa.nombre,
    activo: activo !== undefined ? activo : empresa.activo,
    ...(iaHabilitada !== undefined ? { ia_habilitada: iaHabilitada } : {}),
  });

  return empresa;
};

const deleteEmpresa = async (id) => {
  const { Usuario, Proyecto } = require('../models/index');
  const empresa = await Empresa.findByPk(id);
  if (!empresa) throw new Error('Empresa no encontrada.');

  const countUsuarios = await Usuario.count({ where: { empresa: id } });
  const countProyectos = await Proyecto.count({ where: { empresa: id } });

  if (countUsuarios > 0 || countProyectos > 0) {
    await empresa.update({ activo: false });
    return {
      deleted: false,
      message: `La empresa está asociada a ${countUsuarios} usuario(s) y ${countProyectos} proyecto(s). Ha sido desactivada para evitar errores en el sistema.`
    };
  }

  await empresa.destroy();
  return {
    deleted: true,
    message: 'Empresa eliminada correctamente.'
  };
};

module.exports = {
  getAllEmpresa,
  getActiveEmpresa,
  getEmpresaById,
  existsEmpresaNombreCaseInsensitive,
  createEmpresa,
  updateEmpresa,
  deleteEmpresa,
};
