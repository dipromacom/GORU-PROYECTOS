const http = require('http');
const https = require('https');

const BASE_URL_DEFAULT = 'https://api.groq.com/openai/v1';
const MODELO_DEFAULT = 'openai/gpt-oss-120b';
const MAX_CHARS = 14000;
const MAX_TOKENS = 2200;
const TIMEOUT_MS = 60000;

const SISTEMA = 'Sos el asistente de inteligencia artificial de GORU, especializado en gestión de proyectos. '
    + 'Respondé siempre en español, con tono ejecutivo, claro y accionable. '
    + 'Usá únicamente la información del volcado proporcionado; si falta un dato, indicá que no está disponible '
    + 'en lugar de inventarlo. No repitas el volcado ni incluyas etiquetas HTML.';

const INSTRUCCIONES = {
  recomendaciones:
        'Evaluá el estado del proyecto basándote en la información de abajo del avance del proyecto. '
        + 'Analizá la información del proyecto y dame: '
        + '1) Un resumen ejecutivo de estado, pronóstico de cómo culminará el proyecto en tiempo y costos si se mantienen '
        + 'los índices actuales del proyecto, y recomendaciones en un párrafo de hasta 5 líneas. '
        + '2) Conclusiones del proyecto para ser presentadas a la gerencia. '
        + '3) Siete acciones en forma de lista para hacer la siguiente semana. '
        + '4) Lista de 5 posibles riesgos indicando causa–evento–efecto. '
        + 'Español, estructura clara por apartados.\n\n',
  plan:
        'Evaluá el estado del proyecto basándote en el informe de avance y el volcado siguiente. '
        + 'Proponé un plan ejecutivo de próximos pasos: prioridades, responsables sugeridos cuando aplique, y alertas. '
        + 'Español, secciones numeradas.\n\n',
  hoy:
        'Rol: asistente Goru. El proyecto está en marcha: evaluá su estado basándote en la información de abajo. '
        + 'Analizá esa información y respondé de forma muy breve con: '
        + '(1) las 5 acciones críticas que debo hacer el día de hoy; '
        + '(2) una lista de 3 posibles riesgos críticos que identifiques hoy; '
        + '(3) una conclusión del estado del proyecto en tono ejecutivo, en un solo párrafo de hasta 5 líneas. '
        + 'Solo el día actual; no planees más allá de hoy. Español.\n\n',
};

function crearError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.publicMessage = message;
  return err;
}

function truncarContenido(contenido) {
  if (contenido.length <= MAX_CHARS) return contenido;
  return `${contenido.slice(0, MAX_CHARS - 60)}\n[--- GORU: volcado truncado por límite de la POC ---]`;
}

function mensajePorEstado(status, detalle) {
  if (status === 401 || status === 403) {
    return 'La clave de IA no es válida o no tiene permisos. Revise IA_API_KEY en el API.';
  }
  if (status === 429) {
    return 'Se alcanzó la cuota gratuita del proveedor de IA. Intente nuevamente más tarde.';
  }
  if (status >= 500) {
    return 'El proveedor de IA no está disponible en este momento. Intente nuevamente.';
  }
  return detalle || 'No se pudo generar la respuesta de IA.';
}

function llamarProveedor(url, apiKey, body) {
  return new Promise((resolve, reject) => {
    const destino = new URL(url);
    const transporte = destino.protocol === 'http:' ? http : https;
    const data = JSON.stringify(body);
    const req = transporte.request(destino, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data),
      },
      timeout: TIMEOUT_MS,
    }, (res) => {
      let respuesta = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => { respuesta += chunk; });
      res.on('end', () => {
        let json = null;
        try {
          json = JSON.parse(respuesta);
        } catch (e) {
          json = null;
        }
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(json);
          return;
        }
        const detalle = json && json.error && json.error.message ? json.error.message : '';
        const status = res.statusCode;
        let statusCode = 502;
        if (status === 429) statusCode = 429;
        else if (status === 401 || status === 403) statusCode = 503;
        reject(crearError(statusCode, mensajePorEstado(status, detalle)));
      });
    });
    req.on('timeout', () => {
      req.destroy(crearError(504, 'La generación de IA tardó demasiado. Intente nuevamente.'));
    });
    req.on('error', (error) => {
      if (error.statusCode) {
        reject(error);
        return;
      }
      reject(crearError(502, 'No se pudo conectar con el proveedor de IA. Verifique la conexión.'));
    });
    req.write(data);
    req.end();
  });
}

async function generarRespuestaIa(params) {
  const tipo = params && params.tipo;
  const instruccion = INSTRUCCIONES[tipo];
  if (!instruccion) {
    throw crearError(400, 'Tipo de solicitud de IA no válido.');
  }
  const contenidoOriginal = params && typeof params.contenido === 'string' ? params.contenido : '';
  if (contenidoOriginal.trim() === '') {
    throw crearError(400, 'No hay información del proyecto para analizar.');
  }
  const apiKey = process.env.IA_API_KEY || process.env.GROQ_API_KEY || '';
  if (apiKey === '') {
    throw crearError(503, 'La IA no está configurada: defina IA_API_KEY en el API.');
  }
  const base = (process.env.IA_BASE_URL || BASE_URL_DEFAULT).replace(/\/+$/, '');
  const modelo = process.env.IA_MODEL || MODELO_DEFAULT;
  const contenido = truncarContenido(contenidoOriginal);

  const data = await llamarProveedor(`${base}/chat/completions`, apiKey, {
    model: modelo,
    temperature: 0.3,
    max_tokens: MAX_TOKENS,
    messages: [
      { role: 'system', content: SISTEMA },
      { role: 'user', content: instruccion + contenido },
    ],
  });

  const choices = data && Array.isArray(data.choices) ? data.choices : [];
  const first = choices.length > 0 ? choices[0] : null;
  const message = first && first.message ? first.message : null;
  const texto = message && typeof message.content === 'string' ? message.content.trim() : '';
  if (texto === '') {
    throw crearError(502, 'El proveedor de IA devolvió una respuesta vacía. Intente nuevamente.');
  }
  return { texto, modelo };
}

module.exports = {
  generarRespuestaIa,
  MAX_CHARS,
};
