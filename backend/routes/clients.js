const express = require('express');
const dbAsync = require('../utils/dbAsync');
const authenticateToken = require('../middleware/auth');
const { validateClient, validateId, validateSearchQuery } = require('../middleware/validators');
const corsMiddleware = require('../middleware/cors');
const { strictLimiter } = require('../middleware/rateLimiter');
const { handleDatabaseError } = require('../utils/errorHandler');
const { buildClientSearchQuery, getClientsCountQuery } = require('../utils/searchFilters');
const { logger } = require('../utils/logger');
const { logAudit } = require('../utils/auditLogger');

const router = express.Router();

// Middleware для CORS (централизованный)
router.use(corsMiddleware);

// Получить всех клиентов пользователя с поиском и фильтрацией
router.get('/', authenticateToken, validateSearchQuery, async (req, res) => {
    try {
        logger.info('Получение клиентов для пользователя', { userId: req.user.userId || req.user.id });
        
        const userId = req.user.userId || req.user.id;
        
        // Проверяем, что userId существует
        if (!userId) {
            logger.error('userId отсутствует в токене', null, { user: req.user });
            return res.status(400).json({ error: 'Некорректный токен авторизации' });
        }

        // Получаем параметры запроса
        const filters = {
            search: req.query.search || '',
            limit: req.query.limit ? parseInt(req.query.limit) : null,
            offset: req.query.offset ? parseInt(req.query.offset) : 0,
            sortBy: req.query.sortBy || 'created_at',
            sortOrder: req.query.sortOrder || 'DESC'
        };

        // Строим запрос с фильтрами
        const { query, params } = buildClientSearchQuery(filters);
        const allParams = [userId, ...params];

        // Получаем общее количество (для пагинации)
        const countQuery = getClientsCountQuery(filters);
        const countParams = [userId, ...countQuery.params];

        // Выполняем запросы параллельно
        const [clients, countResult] = await Promise.all([
            dbAsync.all(query, allParams),
            dbAsync.get(countQuery.query, countParams)
        ]);

        const total = countResult?.count || 0;

        logger.success(`Найдено клиентов: ${clients?.length || 0} из ${total}`, {
            found: clients?.length || 0,
            total: total,
            filters: filters
        });
        
        res.json({
            data: clients || [],
            pagination: {
                total: total,
                limit: filters.limit,
                offset: filters.offset,
                hasMore: filters.limit ? (filters.offset + (clients?.length || 0)) < total : false
            }
        });
    } catch (error) {
        logger.error('Ошибка при получении клиентов', error, { userId: req.user?.userId });
        return handleDatabaseError(error, res, process.env.NODE_ENV === 'production');
    }
});

// Получить клиента по ID
router.get('/:id', authenticateToken, validateId, async (req, res) => {
    try {
        const clientId = req.params.id;
        const userId = req.user.userId || req.user.id;
        
        logger.debug('Получение клиента', { clientId });
        
        const client = await dbAsync.get(
            "SELECT * FROM clients WHERE id = ? AND user_id = ?",
            [clientId, userId]
        );
        
        if (!client) {
            return res.status(404).json({ error: 'Клиент не найден' });
        }
        
        res.json(client);
    } catch (error) {
        logger.error('Ошибка при получении клиента', error, { clientId: req.params.id, userId: req.user?.userId });
        return handleDatabaseError(error, res, process.env.NODE_ENV === 'production');
    }
});

// Создать нового клиента
router.post('/', authenticateToken, strictLimiter, validateClient, async (req, res) => {
    try {
        const { name, email, phone, company } = req.body;
        const userId = req.user.userId || req.user.id;

        logger.info('Создание нового клиента', { name, phone, company });

        // Проверяем, что userId существует
        if (!userId) {
            logger.error('userId отсутствует в токене', null, { user: req.user });
            return res.status(400).json({ error: 'Некорректный токен авторизации' });
        }
        
        // Проверяем, что пользователь существует в базе
        const user = await dbAsync.get("SELECT id FROM users WHERE id = ?", [userId]);
        
        if (!user) {
            logger.error('Пользователь не найден в базе', null, { userId });
            return res.status(400).json({ error: 'Пользователь не найден. Выполните повторный вход.' });
        }
        
        // Создаем клиента
        const result = await dbAsync.run(
            "INSERT INTO clients (name, email, phone, company, user_id) VALUES (?, ?, ?, ?, ?)",
            [name.trim(), email?.trim() || '', phone?.trim() || '', company?.trim() || '', userId]
        );

        logger.success('Клиент создан', { clientId: result.lastID });

        // Логируем в audit_log
        logAudit({
            userId: userId,
            entityType: 'client',
            entityId: result.lastID,
            action: 'CREATE',
            newValues: {
                name: name.trim(),
                email: email?.trim() || '',
                phone: phone?.trim() || '',
                company: company?.trim() || ''
            },
            request: req
        });

        // Получаем созданного клиента
        const client = await dbAsync.get(
            "SELECT * FROM clients WHERE id = ?",
            [result.lastID]
        );

        res.status(201).json(client);
    } catch (error) {
        logger.error('Ошибка при создании клиента', error, { userId: req.user?.userId });
        return handleDatabaseError(error, res, process.env.NODE_ENV === 'production');
    }
});

// Обновить клиента
router.put('/:id', authenticateToken, strictLimiter, validateId, validateClient, async (req, res) => {
    try {
        const clientId = req.params.id;
        const { name, email, phone, company } = req.body;
        const userId = req.user.userId || req.user.id;

        logger.info('Обновление клиента', { clientId });

        // Сначала получаем текущего клиента для аудита
        const oldClient = await dbAsync.get(
            "SELECT * FROM clients WHERE id = ? AND user_id = ?",
            [clientId, userId]
        );

        if (!oldClient) {
            return res.status(404).json({ error: 'Клиент не найден' });
        }

        const oldValues = {
            name: oldClient.name,
            email: oldClient.email || '',
            phone: oldClient.phone || '',
            company: oldClient.company || ''
        };

        const newValues = {
            name: name.trim(),
            email: email?.trim() || '',
            phone: phone?.trim() || '',
            company: company?.trim() || ''
        };

        // Обновляем клиента
        const result = await dbAsync.run(
            "UPDATE clients SET name = ?, email = ?, phone = ?, company = ? WHERE id = ? AND user_id = ?",
            [name.trim(), email?.trim() || '', phone?.trim() || '', company?.trim() || '', clientId, userId]
        );

        if (result.changes === 0) {
            return res.status(404).json({ error: 'Клиент не найден' });
        }

        logger.success('Клиент обновлен', { clientId });

        // Логируем в audit_log
        logAudit({
            userId: userId,
            entityType: 'client',
            entityId: clientId,
            action: 'UPDATE',
            oldValues,
            newValues,
            request: req
        });

        // Получаем обновленного клиента
        const client = await dbAsync.get(
            "SELECT * FROM clients WHERE id = ?",
            [clientId]
        );

        res.json(client);
    } catch (error) {
        logger.error('Ошибка при обновлении клиента', error, { clientId: req.params.id, userId: req.user?.userId });
        return handleDatabaseError(error, res, process.env.NODE_ENV === 'production');
    }
});

// Удалить клиента
router.delete('/:id', authenticateToken, strictLimiter, validateId, async (req, res) => {
    try {
        const clientId = req.params.id;
        const userId = req.user.userId || req.user.id;

        logger.info('Удаление клиента', { clientId });

        // Сначала получаем клиента для аудита
        const client = await dbAsync.get(
            "SELECT * FROM clients WHERE id = ? AND user_id = ?",
            [clientId, userId]
        );

        if (!client) {
            logger.warn('Клиент не найден или не принадлежит пользователю', { clientId });
            return res.status(404).json({ error: 'Клиент не найден' });
        }

        // Сохраняем старые значения для аудита
        const oldValues = {
            name: client.name,
            email: client.email || '',
            phone: client.phone || '',
            company: client.company || ''
        };

        // Удаляем клиента
        const result = await dbAsync.run(
            "DELETE FROM clients WHERE id = ? AND user_id = ?",
            [clientId, userId]
        );

        if (result.changes === 0) {
            logger.warn('Клиент не найден или не принадлежит пользователю', { clientId });
            return res.status(404).json({ error: 'Клиент не найден' });
        }

        logger.success('Клиент удален', { clientId });

        // Логируем в audit_log
        logAudit({
            userId: userId,
            entityType: 'client',
            entityId: clientId,
            action: 'DELETE',
            oldValues,
            request: req
        });

        res.json({ message: 'Клиент успешно удален' });
    } catch (error) {
        logger.error('Ошибка при удалении клиента', error, { clientId: req.params.id, userId: req.user?.userId });
        return handleDatabaseError(error, res, process.env.NODE_ENV === 'production');
    }
});

module.exports = router;

