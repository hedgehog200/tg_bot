const express = require('express');
const authenticateToken = require('../middleware/auth');
const corsMiddleware = require('../middleware/cors');
const { getAuditHistory } = require('../utils/auditLogger');
const { logger } = require('../utils/logger');
const { handleDatabaseError } = require('../utils/errorHandler');

const router = express.Router();

// Middleware для CORS
router.use(corsMiddleware);

/**
 * GET /api/audit
 * Получить историю изменений для пользователя
 * Query params:
 *   - entity_type: тип сущности (ticket, client) - опционально
 *   - entity_id: ID конкретной сущности - опционально
 *   - limit: количество записей (по умолчанию 50)
 *   - offset: смещение (по умолчанию 0)
 */
router.get('/', authenticateToken, async (req, res) => {
    const userId = req.user.userId || req.user.id;
    const entityType = req.query.entity_type || null;
    const entityId = req.query.entity_id ? parseInt(req.query.entity_id) : null;
    const limit = req.query.limit ? parseInt(req.query.limit) : 50;
    const offset = req.query.offset ? parseInt(req.query.offset) : 0;

    if (!userId) {
        logger.error('userId отсутствует в токене', null, { user: req.user });
        return res.status(400).json({ error: 'Некорректный токен авторизации' });
    }

    try {
        // Если не указан entity_type, получаем всю историю пользователя
        // Для этого нужно получить записи из всех типов
        if (!entityType) {
            // Получаем историю для всех типов сущностей
            const [ticketsHistory, clientsHistory] = await Promise.all([
                getAuditHistory(userId, 'ticket', null, limit, offset),
                getAuditHistory(userId, 'client', null, limit, offset)
            ]);

            // Объединяем и сортируем по дате
            const allHistory = [...ticketsHistory, ...clientsHistory]
                .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
                .slice(0, limit);

            logger.success('История аудита получена', {
                userId,
                total: allHistory.length,
                tickets: ticketsHistory.length,
                clients: clientsHistory.length
            });

            return res.json({
                data: allHistory,
                pagination: {
                    limit,
                    offset,
                    total: allHistory.length,
                    hasMore: allHistory.length === limit
                }
            });
        }

        // Получаем историю для конкретного типа сущности
        const history = await getAuditHistory(userId, entityType, entityId, limit, offset);

        logger.success('История аудита получена', {
            userId,
            entityType,
            entityId,
            count: history.length
        });

        res.json({
            data: history,
            pagination: {
                limit,
                offset,
                total: history.length,
                hasMore: history.length === limit
            }
        });
    } catch (error) {
        logger.error('Ошибка при получении истории аудита', error, {
            userId,
            entityType,
            entityId
        });
        return handleDatabaseError(error, res, process.env.NODE_ENV === 'production');
    }
});

module.exports = router;

