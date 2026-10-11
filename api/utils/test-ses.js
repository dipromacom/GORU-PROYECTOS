/**
 * Diagnóstico del envío de correos (Punto 22).
 * Reutiliza la MISMA configuración de producción (env SES + desdeEmail) para
 * detectar el motivo exacto por el que "no llegan los correos de aprobación".
 *
 * Uso en el servidor EC2:
 *   node test-ses.js destinatario@correo.com
 *
 * No modifica lógica de producción: solo envía un correo de prueba.
 */
require('dotenv').config({ path: `.env.${process.env.NODE_ENV}` });

const config = require('./mail-config');
const nodemailer = require('nodemailer');
const aws = require('aws-sdk');

const destino = process.argv[2];

if (!destino) {
    console.error('Uso: node test-ses.js destinatario@correo.com');
    process.exit(1);
}

console.log('--- Configuración detectada ---');
console.log('AWS_REGION      :', config.awsRegion || '(VACÍO — variable AWS_REGION no definida)');
console.log('ACCESS_KEY_ID   :', config.accessKeyId ? `${String(config.accessKeyId).slice(0, 8)}...` : '(VACÍO)');
console.log('SECRET_ACCESS_KEY:', config.secretAccessKey ? '*** (definido)' : '(VACÍO)');
console.log('From (emisor)   :', config.fromEmail);
console.log('Destino         :', destino);
console.log('--------------------------------');

if (!config.accessKeyId || !config.secretAccessKey || !config.awsRegion) {
    console.error('\nFALLO DE CONFIGURACIÓN: faltan credenciales AWS. Revisar variables en .env.production del servidor.');
    process.exit(2);
}

aws.config.update({
    accessKeyId: config.accessKeyId,
    secretAccessKey: config.secretAccessKey,
    region: config.awsRegion,
});

const transporter = nodemailer.createTransport({
    SES: new aws.SES({ apiVersion: '2010-12-01' }),
});

transporter.sendMail({
    from: `"GORU Test" <${config.fromEmail}>`,
    to: [destino],
    subject: '[GORU] Prueba de envío de correo',
    text: 'Si recibe este mensaje, el envío de correos por SES funciona correctamente.',
})
    .then((info) => {
        console.log('ENVÍO EXITOSO, messageId:', info.messageId);
        process.exit(0);
    })
    .catch((err) => {
        console.error('\nENVÍO FALLÓ. Motivo exacto (el mismo que impide los correos de aprobación):');
        console.error(err.message || JSON.stringify(err));
        console.log('\nComúnmente es una de estas causas:');
        console.log(' 1) El remitente', config.fromEmail, 'no está VERIFICADO en SES (error: Email address is not verified / FromEmailAddress is not verified).');
        console.log(' 2) SES en SANDBOX: solo envía a direcciones verificadas (error: Sandbox). Solicitarlo a producción en la consola SES.');
        console.log(' 3) La región', config.awsRegion, 'no es donde SES está habilitado para la cuenta.');
        console.log(' 4) Las credenciales IAM no tienen permiso ses:SendEmail / ses:SendRawEmail.');
        process.exit(3);
    });