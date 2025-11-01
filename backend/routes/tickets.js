const express = require('express');
const dbAsync = require('../utils/dbAsync');
const authenticateToken = require('../middleware/auth');
const { validateTask, validateId, validateSearchQuery, validateMoveTask } = require('../middleware/validators');
const corsMiddleware = require('../middleware/cors');
const { strictLimiter } = require('../middleware/rateLimiter');
const { handleDatabaseError } = require('../utils/errorHandler');
const { buildTicketSearchQuery, getTicketsCountQuery } = require('../utils/searchFilters');
const { logger } = require('../utils/logger');
const { logAudit } = require('../utils/auditLogger');

const router = express.Router();

// Middleware для CORS (централизованный)
router.use(corsMiddleware);

// Получить все задачи пользователя с поиском и фильтрацией
router.get('/', authenticateToken, validateSearchQuery, async (req, res) => {
    try {
        logger.info('Получение задач для пользователя', { username: req.user?.username, userId: req.user?.userId });
        
        const userId = req.user?.userId || req.user?.id;
        
        if (!userId) {
            logger.error('userId отсутствует в токене', null, { user: req.user });
            return res.status(400).json({ error: 'Некорректный токен авторизации' });
        }

        // Получаем параметры запроса
        const filters = {
            search: req.query.search || '',
            column_id: req.query.column_id ? parseInt(req.query.column_id) : null,
            client_id: req.query.client_id ? parseInt(req.query.client_id) : null,
            limit: req.query.limit ? parseInt(req.query.limit) : null,
            offset: req.query.offset ? parseInt(req.query.offset) : 0,
            sortBy: req.query.sortBy || 'column_id',
            sortOrder: req.query.sortOrder || 'ASC'
        };

        // Строим запрос с фильтрами
        const { query, params } = buildTicketSearchQuery(filters, userId);
        
        logger.debug('SQL запрос для задач', { query, params: params.length });

        // Выполняем запросы параллельно
        const [tickets, countResult] = await Promise.all([
            dbAsync.all(query, params),
            dbAsync.get(getTicketsCountQuery(filters, userId).query, getTicketsCountQuery(filters, userId).params)
        ]);

        const total = countResult?.count || 0;

        logger.success(`Найдено задач: ${tickets?.length || 0} из ${total}`, {
            found: tickets?.length || 0,
            total: total,
            filters: filters
        });
        
        res.json({
            data: tickets || [],
            pagination: {
                total: total,
                limit: filters.limit,
                offset: filters.offset,
                hasMore: filters.limit ? (filters.offset + (tickets?.length || 0)) < total : false
            }
        });
    } catch (error) {
        logger.error('Ошибка при получении задач', error, { userId: req.user?.userId });
        return handleDatabaseError(error, res, process.env.NODE_ENV === 'production');
    }
});

// Создать новую задачу
router.post('/', authenticateToken, strictLimiter, validateTask, async (req, res) => {
    try {
        const { title, description, column_id, client_id, amount, project_id } = req.body;
        const userId = req.user.userId || req.user.id;

        logger.info('Создание новой задачи', { title, column_id, client_id, project_id });

        // Получаем максимальную позицию в колонке
        const row = await dbAsync.get(
            "SELECT MAX(position) as max_position FROM tickets WHERE column_id = ? AND user_id = ?",
            [column_id, userId]
        );

        const position = (row?.max_position || 0) + 1;

        const event_date = req.body.event_date || null;
        const event_end_date = req.body.event_end_date || null;

        // Создаем задачу
        const result = await dbAsync.run(
            "INSERT INTO tickets (title, description, column_id, position, user_id, client_id, amount, event_date, event_end_date, project_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [title.trim(), description?.trim() || '', column_id, position, userId, client_id || null, amount || 0, event_date, event_end_date, project_id || null]
        );

        logger.success('Задача создана', { taskId: result.lastID });

        // Логируем в audit_log
        logAudit({
            userId: userId,
            entityType: 'ticket',
            entityId: result.lastID,
            action: 'CREATE',
            newValues: {
                title: title.trim(),
                description: description?.trim() || '',
                column_id,
                position,
                client_id: client_id || null,
                amount: amount || 0
            },
            request: req
        });

        // Получаем созданную задачу с информацией о колонке
        const ticket = await dbAsync.get(
            `SELECT t.*, c.name as column_name, cl.name as client_name, cl.email as client_email, cl.company as client_company 
             FROM tickets t 
             JOIN columns c ON t.column_id = c.id 
             LEFT JOIN clients cl ON t.client_id = cl.id
             WHERE t.id = ?`,
            [result.lastID]
        );

        res.status(201).json(ticket);
    } catch (error) {
        logger.error('Ошибка при создании задачи', error, { userId: req.user?.userId });
        return handleDatabaseError(error, res, process.env.NODE_ENV === 'production');
    }
});

// Обновить задачу
router.put('/:id', authenticateToken, strictLimiter, validateId, validateTask, async (req, res) => {
    try {
        const taskId = req.params.id;
        const { title, description, column_id, client_id, amount } = req.body;
        const userId = req.user.userId || req.user.id;

        logger.info('Обновление задачи', { taskId });

        // Проверяем, принадлежит ли задача пользователю
        const ticket = await dbAsync.get(
            "SELECT * FROM tickets WHERE id = ? AND user_id = ?",
            [taskId, userId]
        );

        if (!ticket) {
            logger.warn('Задача не найдена или не принадлежит пользователю', { taskId });
            return res.status(404).json({ error: 'Задача не найдена' });
        }

        // Если колонка изменилась, нужно пересчитать позицию
        let position = ticket.position;
        if (ticket.column_id !== column_id) {
            const row = await dbAsync.get(
                "SELECT MAX(position) as max_position FROM tickets WHERE column_id = ? AND user_id = ?",
                [column_id, userId]
            );
            position = (row?.max_position || 0) + 1;
        }

        const event_date = req.body.event_date !== undefined ? req.body.event_date : ticket.event_date;
        const event_end_date = req.body.event_end_date !== undefined ? req.body.event_end_date : ticket.event_end_date;

        const oldValues = {
            title: ticket.title,
            description: ticket.description || '',
            column_id: ticket.column_id,
            position: ticket.position,
            client_id: ticket.client_id,
            amount: ticket.amount || 0,
            event_date: ticket.event_date || null,
            event_end_date: ticket.event_end_date || null
        };

        const newValues = {
            title: title.trim(),
            description: description?.trim() || '',
            column_id,
            position,
            client_id: client_id || null,
            amount: amount || 0,
            event_date: event_date || null,
            event_end_date: event_end_date || null
        };

        // Обновляем задачу
        const result = await dbAsync.run(
            "UPDATE tickets SET title = ?, description = ?, column_id = ?, position = ?, client_id = ?, amount = ?, event_date = ?, event_end_date = ? WHERE id = ? AND user_id = ?",
            [title.trim(), description?.trim() || '', column_id, position, client_id || null, amount || 0, event_date, event_end_date, taskId, userId]
        );

        if (result.changes === 0) {
            return res.status(404).json({ error: 'Задача не найдена' });
        }

        logger.success('Задача обновлена', { taskId });

        // Логируем в audit_log
        logAudit({
            userId: userId,
            entityType: 'ticket',
            entityId: taskId,
            action: 'UPDATE',
            oldValues,
            newValues,
            request: req
        });

        // Получаем обновленную задачу
        const updatedTicket = await dbAsync.get(
            `SELECT t.*, c.name as column_name, cl.name as client_name, cl.email as client_email, cl.company as client_company 
             FROM tickets t 
             JOIN columns c ON t.column_id = c.id 
             LEFT JOIN clients cl ON t.client_id = cl.id
             WHERE t.id = ?`,
            [taskId]
        );

        res.json(updatedTicket);
    } catch (error) {
        logger.error('Ошибка при обновлении задачи', error, { taskId: req.params.id, userId: req.user?.userId });
        return handleDatabaseError(error, res, process.env.NODE_ENV === 'production');
    }
});

// Переместить задачу
router.patch('/:id/move', authenticateToken, validateId, validateMoveTask, async (req, res) => {
    try {
        const taskId = req.params.id;
        const { column_id, position } = req.body;
        const userId = req.user.userId || req.user.id;

        logger.debug('Запрос на перемещение задачи', { taskId, column_id, position });

        // Проверяем, принадлежит ли задача пользователю
        const ticket = await dbAsync.get(
            "SELECT * FROM tickets WHERE id = ? AND user_id = ?",
            [taskId, userId]
        );

        if (!ticket) {
            logger.warn('Задача не найдена или не принадлежит пользователю', { taskId });
            return res.status(404).json({ error: 'Задача не найдена' });
        }

        // Обновляем позицию задачи
        await dbAsync.run(
            "UPDATE tickets SET column_id = ?, position = ? WHERE id = ? AND user_id = ?",
            [column_id, position, taskId, userId]
        );

        logger.success('Задача перемещена', { taskId, column_id, position });
        res.json({ message: 'Задача успешно перемещена' });
    } catch (error) {
        logger.error('Ошибка при перемещении задачи', error, { taskId: req.params.id, userId: req.user?.userId });
        return handleDatabaseError(error, res, process.env.NODE_ENV === 'production');
    }
});

// Удалить задачу
router.delete('/:id', authenticateToken, strictLimiter, validateId, async (req, res) => {
    try {
        const taskId = req.params.id;
        const userId = req.user.userId || req.user.id;

        logger.info('Удаление задачи', { taskId });

        // Сначала получаем задачу для аудита
        const ticket = await dbAsync.get(
            "SELECT * FROM tickets WHERE id = ? AND user_id = ?",
            [taskId, userId]
        );

        if (!ticket) {
            logger.warn('Задача не найдена или не принадлежит пользователю', { taskId });
            return res.status(404).json({ error: 'Задача не найдена' });
        }

        // Сохраняем старые значения для аудита
        const oldValues = {
            title: ticket.title,
            description: ticket.description || '',
            column_id: ticket.column_id,
            position: ticket.position,
            client_id: ticket.client_id,
            amount: ticket.amount || 0
        };

        // Удаляем задачу
        const result = await dbAsync.run(
            "DELETE FROM tickets WHERE id = ? AND user_id = ?",
            [taskId, userId]
        );

        if (result.changes === 0) {
            logger.warn('Задача не найдена или не принадлежит пользователю', { taskId });
            return res.status(404).json({ error: 'Задача не найдена' });
        }

        logger.success('Задача удалена', { taskId });

        // Логируем в audit_log
        logAudit({
            userId: userId,
            entityType: 'ticket',
            entityId: taskId,
            action: 'DELETE',
            oldValues,
            request: req
        });

        res.json({ message: 'Задача успешно удалена' });
    } catch (error) {
        logger.error('Ошибка при удалении задачи', error, { taskId: req.params.id, userId: req.user?.userId });
        return handleDatabaseError(error, res, process.env.NODE_ENV === 'production');
    }
});

module.exports = router;