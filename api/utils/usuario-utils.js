/* eslint-disable no-unused-vars */
/* eslint-disable prefer-const */
require("dotenv").config({ path: `.env.${process.env.NODE_ENV}` });
const bcrypt = require('bcrypt');
const path = require('path');
const { Op } = require('sequelize');
const { Usuario } = require('../models/index');
const {
  Empresa, Persona, TipoLicencia, NivelPermiso, DirectorProyecto,
  Proyecto, Menu, ContactoTelefonico, Direccion, TipoTelefono,
  TipoDireccion, Ciudad, Rol, Permiso,
} = require('../models/index');
const { saveLog } = require('./log-service');

const logger = require('../logger/logger');

const file = path.basename(__filename);

const DateUils = require('./date-utils');
const TipoLicenciaUtils = require('./tipo-licencia-utils');
const { PLAN_PERSONAL_ID } = require('../constants/plan-licencia');

let DEFAULT_ROL_ID = null;

(async () => {
  try {
    const defaultRol = await Rol.findOne({ where: { nombre: 'colaborador' } });
    if (defaultRol) {
      DEFAULT_ROL_ID = defaultRol.id;
    } else {
      logger.warn({ message: 'Rol por defecto "colaborador" no encontrado. Esto puede causar errores de FK.' });
    }
  } catch (e) {
    logger.error({ message: `Error al obtener Rol por defecto: ${e.message}` });
  }
})();

const getUsuarioById = async (id) => {
  const item = await Usuario.findOne({
    where: {
      id, suspendido: false, eliminado: false,
    },
    attributes: ['id', 'username', 'persona', 'tipo_licencia', 'empresa', 'es_super_admin'],
    include: [
      {
        model: Persona,
        as: 'Persona',
        include: [
          {
            model: DirectorProyecto,
            as: 'DirectorProyecto',
            attributes: ['id', 'activo'],
            include: {
              model: Proyecto,
              as: 'Proyecto',
              where: { activo: true },
              required: false,
            },
          },
          {
            model: ContactoTelefonico,
            as: 'TipoTelefono',
            attributes: ['id', 'telefono'],
            include: {
              model: TipoTelefono,
              as: 'TipoTelefono',
              attributes: ['id', 'nombre'],
            },
          },
          {
            model: Direccion,
            as: 'TipoDireccion',
            attributes: ['id'],
            include: [
              {
                model: TipoDireccion,
                as: 'TipoDireccion',
                attributes: ['id', 'nombre'],
              },
              {
                model: Ciudad,
                as: 'Ciudad',
                attributes: ['id', 'nombre', 'pais'],
              },
            ],
          },
        ],
      },
      {
        model: Rol,
        as: 'Rol',
        attributes: ['id', 'nombre'], // Sólo nombre del rol
        include: { // Incluir los permisos del rol (opcional, pero útil)
          model: Permiso,
          as: 'permisos',
          attributes: ['nombre'],
          through: { attributes: [] } // No incluir campos de la tabla pivote
        }
      },
      {
        model: Empresa,
        as: 'Empresa',
        attributes: ['id', 'nombre'],
      },
      {
        model: NivelPermiso,
        as: 'NivelPermiso',
        attributes: ['id', 'nombre', 'abreviatura'],
      },
      {
        model: TipoLicencia,
        as: 'TipoLicencia',
        include: {
          model: Menu,
          as: 'PermisoLicencia',
          attributes: ['id', 'nombre'],
          through: {
            attributes: [],
          },
        },
      },
    ],
  });

  return item;
};

const createUsuario = async (data) => {
  try {
    let {
      empresa, persona, tipoLicencia, nivelPermiso, username, clave, awsId,
    } = data;

    const rol_id = data.rol_id || DEFAULT_ROL_ID;
    if (!rol_id) {
      throw new Error('No se pudo determinar el ID del rol para el nuevo usuario.');
    }

    const normalizedEmail = username.toLowerCase().trim();

    const existente = await Usuario.findOne({ where: { username: normalizedEmail } });
    if (existente) {
      throw new Error(`Ya existe un usuario con el email ${normalizedEmail}.`);
    }

    const hashedPassword = bcrypt.hashSync(clave, Number(process.env.SALT_ROUNDS));

    const tipoLicenciaFinal = (tipoLicencia !== undefined && tipoLicencia !== null)
      ? tipoLicencia
      : PLAN_PERSONAL_ID;

    const usuario = await Usuario.create({
      empresa,
      persona,
      tipo_licencia: tipoLicenciaFinal,
      nivel_permiso: nivelPermiso,
      username: normalizedEmail,
      clave: hashedPassword,
      fecha_creacion: DateUils.getLocalDate(),
      ultima_sesion: null,
      fecha_suspension: null,
      fecha_eliminacion: null,
      fecha_limite_licencia: null,
      suspendido: false,
      eliminado: false,
      aws_id: awsId,
      confirmado: false,
      rol_id: rol_id,
    });

    await saveLog({
      userId: usuario.id, // El ID del usuario que fue creado
      actionType: 'USER_CREATED',
      resourceType: 'Usuario',
      resourceId: usuario.id,
      details: {
        email: usuario.username,
        rol_id: usuario.rol_id
      }
    });

    return usuario;
  } catch (error) {
    logger.error({
      message: error.message,
      source: file,
      method: "createUsuario()",
      params: data
    });

    throw error;
  }
};

const getUsuarioByEmail = async (email) => {
  try {
    const usuario = await Usuario.findOne({
      where: { username: email },
      include: [
        {
          model: Rol,
          as: 'Rol',
          attributes: ['id', 'nombre'],
          include: {
            model: Permiso,
            as: 'permisos',
            attributes: ['nombre'],
            through: { attributes: [] },
          },
        },
        {
          model: TipoLicencia,
          as: 'TipoLicencia',
          attributes: ['id', 'nombre'],
        },
      ],
    });

    return usuario;
  } catch (error) {
    logger.error({
      message: error.message,
      source: file,
      method: "getUsuarioByEmail()",
      params: email
    });

    throw error;
  }
};

const getUsuarioByAwsId = async (awsId) => {
  try {
    const usuario = await Usuario.findOne({
      where: { aws_id: awsId },
    });

    return usuario;
  } catch (error) {
    logger.error({
      message: error.message,
      source: file,
      method: "getUsuarioByAwsId()"
    });

    throw error;
  }
};

const getOnbStep = (usuario) => {
  /*   let page = '/desktop';
    if (usuario.tipo_licencia === null) {
      page = '/membership';
    } */

  const page = '/membership';
  return page;
};

const setTipoLicencia = async (usuario, tipoLicenciaId) => {
  try {
    const tipoLicencia = await TipoLicenciaUtils.getTipoLicenciaById(tipoLicenciaId);
    await usuario.setTipoLicencia(tipoLicencia);
    return true;
  } catch (error) {
    logger.error({
      message: error.message,
      source: file,
      method: "setTipoLicencia()",
    });

    throw error;
  }
};

/**
 * Asigna tipo de licencia por id de usuario (p. ej. panel admin).
 */
const setTipoLicenciaForUsuarioId = async (userId, tipoLicenciaId) => {
  const usuario = await Usuario.findByPk(userId);
  if (!usuario) {
    throw new Error(`Usuario con ID ${userId} no encontrado.`);
  }
  await setTipoLicencia(usuario, tipoLicenciaId);
  return getUsuarioById(userId);
};

/**
 * Listado paginado para administración de plataforma.
 */
const listUsuariosForAdmin = async ({ limit, offset, q }) => {
  const lim = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 100);
  const off = Math.max(parseInt(offset, 10) || 0, 0);
  const where = { suspendido: false, eliminado: false };
  const trimmed = q != null && String(q).trim() !== '' ? String(q).trim() : '';
  if (trimmed) {
    where.username = { [Op.iLike]: `%${trimmed}%` };
  }
  const { count, rows } = await Usuario.findAndCountAll({
    where,
    limit: lim,
    offset: off,
    attributes: ['id', 'username', 'tipo_licencia', 'empresa', 'es_super_admin', 'fecha_creacion', 'fecha_limite_licencia'],
    include: [
      { model: TipoLicencia, as: 'TipoLicencia', attributes: ['id', 'nombre'], required: false },
      { model: Empresa, as: 'Empresa', attributes: ['id', 'nombre'], required: false },
    ],
    order: [['id', 'DESC']],
  });
  return { total: count, limit: lim, offset: off, rows };
};

/**
 * Indica si un usuario tiene su habilitación temporal vencida (Punto 23).
 * @param {object|null|undefined} usuario
 * @returns {boolean}
 */
const esUsuarioVencido = (usuario) => {
  if (!usuario || !usuario.fecha_limite_licencia) return false;
  const limite = new Date(usuario.fecha_limite_licencia).getTime();
  if (Number.isNaN(limite)) return false;
  return limite < Date.now();
};

/**
 * Asigna (o limpia con null) la fecha límite de habilitación de un usuario.
 * @param {number} userId
 * @param {Date|string|null} fecha null = "indefinido"
 */
const setFechaLimiteLicenciaForUsuarioId = async (userId, fecha) => {
  const usuario = await Usuario.findByPk(userId);
  if (!usuario) {
    throw new Error(`Usuario con ID ${userId} no encontrado.`);
  }

  let fechaFinal = null;
  if (fecha !== null && fecha !== undefined && String(fecha).trim() !== '') {
    const d = new Date(fecha);
    if (Number.isNaN(d.getTime())) {
      const err = new Error('La fecha límite de habilitación no es válida.');
      err.statusCode = 400;
      throw err;
    }
    // Vencimiento al final del día indicado para no bloquear antes de tiempo.
    fechaFinal = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 23, 59, 59, 999));
  }

  await usuario.update({
    fecha_limite_licencia: fechaFinal,
    // Si se asigna una fecha futura, reactivar (quitar bloqueo) si estaba vencido por esta causa.
    ...(fechaFinal && fechaFinal.getTime() > Date.now() && usuario.suspendido ? { suspendido: false, fecha_suspension: null } : {}),
  });

  return usuario.get ? usuario.get({ plain: true }) : usuario;
};

/**
 * Bloqueo automático (Punto 23): suspende a todos los usuarios no super admin
 * cuya fecha límite de habilitación ya pasó.
 * @returns {Promise<number>} cantidad de usuarios bloqueados
 */
const bloquearUsuariosVencidos = async () => {
  const ahora = new Date();
  const [afectados] = await Usuario.update(
    { suspendido: true, fecha_suspension: ahora },
    {
      where: {
        suspendido: false,
        eliminado: false,
        es_super_admin: false,
        fecha_limite_licencia: { [Op.lt]: ahora },
      },
    }
  );
  return afectados;
};

const updatePassword = async (usuario, password) => {
  try {
    const hashedPassword = bcrypt.hashSync(password, Number(process.env.SALT_ROUNDS));
    await usuario.update({ clave: hashedPassword });

    await saveLog({
      userId: usuario.id,
      actionType: 'PASSWORD_UPDATED',
      resourceType: 'Usuario',
      resourceId: usuario.id,
      details: {
        message: `Contraseña de usuario ${usuario.username} cambiada.`
      }
    });

    return usuario;
  } catch (error) {
    logger.error({
      message: error.message,
      source: file,
      method: "updatePassword()",
      params: { usuario }
    });

    throw error;
  }
}

/**
 * Actualiza el rol de un usuario existente.
 * @param {number} userId - ID del usuario a modificar.
 * @param {number} rolId - Nuevo ID del rol a asignar.
 * @returns {Promise<Usuario>} El objeto Usuario actualizado (con su rol y permisos cargados).
 */
const updateUsuarioRol = async (userId, rolId) => {
  try {
    const usuario = await Usuario.findByPk(userId);

    if (!usuario) {
      throw new Error(`Usuario con ID ${userId} no encontrado.`);
    }

    const oldRolId = usuario.rol_id;

    // Verificación de existencia del Rol
    const rolExiste = await Rol.findByPk(rolId);

    if (!rolExiste) {
      throw new Error(`Rol con ID ${rolId} no encontrado.`);
    }

    // Actualizar el rol_id
    await usuario.update({ rol_id: rolId });

    await saveLog({
      userId: userId, // Usuario afectado. Mejorar si tienes el ID del admin.
      actionType: 'USER_ROL_UPDATED',
      resourceType: 'Usuario',
      resourceId: userId,
      details: {
        rol_id: {
          old: oldRolId,
          new: rolId
        }
      }
    });

    // Obtener el usuario completo con las nuevas asociaciones (rol y permisos) para la respuesta
    const updatedUsuario = await getUsuarioById(userId);

    return updatedUsuario;
  } catch (error) {
    logger.error({
      message: error.message,
      source: file,
      method: "updateUsuarioRol()",
      params: { userId, rolId },
    });
    throw error;
  }
};

/**
 * Actualiza la empresa de un usuario existente.
 * @param {number} userId - ID del usuario a modificar.
 * @param {number} empresaId - Nuevo ID de la empresa a asignar.
 * @returns {Promise<Usuario>} El objeto Usuario actualizado (con su nueva empresa).
 */
const updateUsuarioEmpresa = async (userId, empresaId) => {
  try {
    const usuario = await Usuario.findByPk(userId);

    if (!usuario) {
      throw new Error(`Usuario con ID ${userId} no encontrado.`);
    }

    // Verificación de existencia de la Empresa
    const empresaExiste = await Empresa.findByPk(empresaId);

    if (!empresaExiste) {
      throw new Error(`Empresa con ID ${empresaId} no encontrado.`);
    }

    await usuario.update({ empresa: empresaId });

    // Obtener el usuario completo con las nuevas asociaciones
    const updatedUsuario = await getUsuarioById(userId);

    return updatedUsuario;
  } catch (error) {
    logger.error({
      message: error.message,
      source: file,
      method: "updateUsuarioEmpresa()",
      params: { userId, empresaId },
    });
    throw error;
  }
};

/**
 * Obtiene todos los usuarios que pertenecen a una empresa específica.
 * @param {number} empresaId - ID de la empresa.
 * @returns {Promise<Array<Usuario>>} Lista de usuarios de la empresa.
 */
const getUsuariosByEmpresaId = async (empresaId) => {
  try {
    const items = await Usuario.findAll({
      where: {
        empresa: empresaId,
      },
      attributes: ['id', 'username', 'empresa', 'fecha_creacion'],

      include: [
        {
          model: Rol,
          as: 'Rol',
          attributes: ['id', 'nombre'],
        },
        {
          model: Empresa,
          as: 'Empresa',
          attributes: ['id', 'nombre'],
        },
      ],
      order: [['username', 'ASC']], // Ordenamos por el campo de correo
    });
    return items;
  } catch (error) {
    // logger.error({ ... }); 
    throw error;
  }
};

module.exports = {
  getUsuarioById,
  createUsuario,
  getUsuarioByEmail,
  getOnbStep,
  setTipoLicencia,
  setTipoLicenciaForUsuarioId,
  listUsuariosForAdmin,
  updatePassword,
  getUsuarioByAwsId,
  updateUsuarioRol,
  updateUsuarioEmpresa,
  getUsuariosByEmpresaId,
  esUsuarioVencido,
  setFechaLimiteLicenciaForUsuarioId,
  bloquearUsuariosVencidos,
};
