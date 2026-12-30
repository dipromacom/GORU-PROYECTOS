const path = require('path');
const iaUtils = require('../utils/ia-utils');
const configIaUtils = require('../utils/config-ia-utils');
const logger = require('../logger/logger');

const file = path.basename(__filename);

const generar = async (req, res) => {
  try {
    const usuarioId = req.userPayload && req.userPayload.id;
    const config = await configIaUtils.getConfigPublicaParaUsuario(usuarioId);
    if (!config.ia_habilitada) {
      return res.status(403).json({
        success: false,
        message: 'La inteligencia artificial está deshabilitada para la plataforma o para su empresa.',
      });
    }
    const resultado = await iaUtils.generarRespuestaIa(req.body || {});
    return res.status(200).json({
      success: true,
      texto: resultado.texto,
      modelo: resultado.modelo,
    });
  } catch (error) {
    logger.error({
      message: error.message,
      source: file,
      method: 'generar()',
    });
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.publicMessage || 'Ocurrió un error al generar la respuesta de IA. Intente nuevamente.',
    });
  }
};

module.exports = {
  generar,
};
