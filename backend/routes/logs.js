/**
 * Маршрут для приема логов от frontend
 * Принимает только критические ошибки в production
 */

const express = require('express');
const { logger } = require('../utils/logger');
const { logSuspiciousRequest } = require('../utils/securityLogger');

const router = express.Router();

/**
 * POST /api/logs
 * Принимает логи от frontend
 */
router.post('/', (req, res) => {
    try {
        const { level, message, data, timestamp, userAgent, url } = req.body;

        // Валидация
        if (!level || !message) {
            return res.status(400).json({ error: 'Level и message обязательны' });
        }

        // Принимаем только ERROR и CRITICAL уровни
        const allowedLevels = ['ERROR', 'CRITICAL'];
        if (!allowedLevels.includes(level)) {
            return res.status(400).json({ error: 'Разрешены только ERROR и CRITICAL уровни' });
        }

        // Логируем на сервере
        const logData = {
            source: 'frontend',
            level,
            message,
            data: data || {},
            timestamp: timestamp || new Date().toISOString(),
            userAgent,
            url
        };

        if (level === 'CRITICAL') {
            logger.error(`[FRONTEND CRITICAL] ${message}`, null, logData);
        } else {
            logger.error(`[FRONTEND ERROR] ${message}`, null, logData);
        }

        // Проверяем на подозрительную активность
        if (data && typeof data === 'object') {
            const dataStr = JSON.stringify(data).toLowerCase();
            if (dataStr.includes('sql') || dataStr.includes('script') || dataStr.includes('eval')) {
                logSuspiciousRequest(req, 'Подозрительные данные в логе от frontend');
            }
        }

        res.status(200).json({ success: true });
    } catch (error) {
        logger.error('Ошибка обработки лога от frontend', error);
        res.status(500).json({ error: 'Ошибка обработки лога' });
    }
});

module.exports = router;

