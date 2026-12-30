const express = require('express');
const SecurityUtils = require('../utils/security-utils');
const IaController = require('../controllers/ia');

const router = express.Router();

router.post('/ia/generar', SecurityUtils.validateToken(IaController.generar));

module.exports = router;
