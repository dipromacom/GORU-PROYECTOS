const GoogleDriveService = require('../utils/google-drive-service');
const SecurityUtils = require('../utils/security-utils');
const db = require('../models');

const { Usuario } = db;

/**
 * Resuelve el redirect_uri de OAuth de Google.
 *
 * El error `redirect_uri_mismatch` se produce cuando esta URI no coincide
 * EXACTAMENTE con la registrada en Google Cloud Console. Detrás de un proxy
 * (EC2/nginx) el host/protocolo derivados de la request suelen ser incorrectos,
 * por eso se prioriza la configuración explícita:
 *
 *   1. GOOGLE_REDIRECT_URI (variable dedicada, máxima prioridad).
 *   2. REACT_APP_API_URL / API_PUBLIC_URL + '/api/auth/google/callback'
 *      (URL pública del API ya usada en el resto del proyecto).
 *   3. Derivada de la request, respetando cabeceras de proxy.
 */
const getRedirectUri = (req) => {
    const explicit = (process.env.GOOGLE_REDIRECT_URI || '').trim();
    if (explicit) return explicit.replace(/\/$/, '');

    const apiBase = (process.env.API_PUBLIC_URL || process.env.REACT_APP_API_URL || '')
        .trim()
        .replace(/\/$/, '');
    if (apiBase) return `${apiBase}/api/auth/google/callback`;

    const protoHeader = (req.get('x-forwarded-proto') || '').split(',')[0].trim();
    const protocol = protoHeader || req.protocol || 'http';
    const host = req.get('x-forwarded-host') || req.get('host');
    return `${protocol}://${host}/api/auth/google/callback`;
};

const connectGoogle = async (req, res) => {
    try {
        let token = req.query.token || (req.headers.authorization ? req.headers.authorization.split(' ')[1] : null);
        if (!token || token === 'undefined' || token === 'null') {
            return res.status(401).send('Token de autenticación requerido');
        }
        if (token.startsWith('Bearer ')) {
            token = token.slice(7);
        }
        const decoded = SecurityUtils.decodeToken(`Bearer ${token}`);
        const state = JSON.stringify({ userId: decoded.id });
        const redirectUri = getRedirectUri(req);
        console.info(`[Google OAuth] redirect_uri utilizado: ${redirectUri}`);
        const authUrl = GoogleDriveService.getAuthUrl(redirectUri, state);
        return res.redirect(authUrl);
    } catch (e) {
        console.error('Error al iniciar OAuth Google:', e);
        return res.status(400).send(`Token inválido o error en solicitud: ${e.message}`);
    }
};

const googleCallback = async (req, res) => {
    const redirectUri = getRedirectUri(req);
    try {
        const { code, state, error } = req.query;
        if (error) {
            return res.status(400).send(`Error de autorización en Google: ${error}`);
        }
        if (!code || !state) {
            return res.status(400).send('Parámetros de callback insuficientes');
        }

        const { userId } = JSON.parse(state);
        const tokens = await GoogleDriveService.getTokensFromCode(code, redirectUri);

        if (!tokens.refresh_token) {
            console.warn('Google no devolvió refresh_token (posible consentimiento previo)');
        }

        let userEmail = null;
        if (tokens.access_token) {
            try {
                userEmail = await GoogleDriveService.getUserEmail(tokens.access_token);
            } catch (e) {
                console.warn('No se pudo obtener el email del usuario:', e.message);
            }
        }

        const user = await Usuario.findByPk(userId);
        if (user) {
            const updateData = {};
            if (tokens.refresh_token) updateData.google_refresh_token = tokens.refresh_token;
            if (userEmail) updateData.google_connected_email = userEmail;
            await user.update(updateData);
        }

        return res.send(`
            <!DOCTYPE html>
            <html>
            <head><title>Google Drive Conectado</title></head>
            <body style="font-family: sans-serif; text-align: center; padding-top: 50px;">
                <h2>¡Google Drive conectado con éxito!</h2>
                <p>Ya puedes cerrar esta ventana y regresar a Goru.</p>
                <script>
                    if (window.opener) {
                        window.opener.postMessage({ type: 'GOOGLE_DRIVE_CONNECTED' }, '*');
                        setTimeout(function() { window.close(); }, 1500);
                    }
                </script>
            </body>
            </html>
        `);
    } catch (e) {
        console.error('Error en googleCallback:', e);
        const esMismatch = /redirect_uri_mismatch/i.test(e.message || '');
        if (esMismatch) {
            const uriSeguro = String(redirectUri).replace(/</g, '&lt;').replace(/>/g, '&gt;');
            return res.status(400).send(`
                <!DOCTYPE html>
                <html><head><title>Error de configuración de Google Drive</title></head>
                <body style="font-family: sans-serif; text-align: center; padding-top: 50px;">
                    <h2>No se pudo conectar Google Drive</h2>
                    <p>La URI de redirección no coincide con la registrada en Google Cloud Console.</p>
                    <p>URI usada: <code>${uriSeguro}</code></p>
                    <p>Agregue esta URI exacta en las credenciales OAuth (Google Cloud Console → Credenciales → URI de redireccionamiento autorizados) o configure la variable de entorno <code>GOOGLE_REDIRECT_URI</code>.</p>
                    <p>Luego puede cerrar esta ventana y volver a intentar.</p>
                </body></html>
            `);
        }
        return res.status(500).send(`Error al vincular cuenta de Google Drive: ${e.message}`);
    }
};

const getGoogleStatus = async (req, res) => {
    try {
        const userId = req.userPayload.id;
        const user = await Usuario.findByPk(userId);
        if (!user) {
            return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
        }
        return res.status(200).json({
            success: true,
            connected: Boolean(user.google_refresh_token),
            email: user.google_connected_email || null,
        });
    } catch (e) {
        console.error('Error en getGoogleStatus:', e);
        return res.status(500).json({ success: false, message: 'Error interno' });
    }
};

const disconnectGoogle = async (req, res) => {
    try {
        const userId = req.userPayload.id;
        const user = await Usuario.findByPk(userId);
        if (user) {
            await user.update({
                google_refresh_token: null,
                google_connected_email: null,
            });
        }
        return res.status(200).json({ success: true, message: 'Google Drive desvinculado' });
    } catch (e) {
        console.error('Error en disconnectGoogle:', e);
        return res.status(500).json({ success: false, message: 'Error al desvincular' });
    }
};

module.exports = {
    connectGoogle,
    googleCallback,
    getGoogleStatus,
    disconnectGoogle,
};
