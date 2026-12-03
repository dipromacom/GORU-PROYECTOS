-- Clasificación del To Do: Bug, Problema, Impedimento, General.
-- Ejecutar manualmente en cada entorno (no hay sequelize.sync).
ALTER TABLE tarea ADD COLUMN IF NOT EXISTS tipo VARCHAR(20) DEFAULT 'GENERAL';
UPDATE tarea SET tipo = 'GENERAL' WHERE tipo IS NULL;
