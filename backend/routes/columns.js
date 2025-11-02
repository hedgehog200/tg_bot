const express = require('express');
const dbAsync = require('../utils/dbAsync');
const authenticateToken = require('../middleware/auth');
const { validateColumn, validateId } = require('../middleware/validators');
const corsMiddleware = require('../middleware/cors');
const { strictLimiter } = require('../middleware/rateLimiter');
const { handleDatabaseError } = require('../utils/errorHandler');
const { logger } = require('../utils/logger');
const { getCachedColumns, invalidateColumnsCache } = require('../utils/cache');

const router = express.Router();

// Middleware для CORS (централизованный)
router.use(corsMiddleware);

// Получить все колонки текущего пользователя (с кешированием)
router.get('/', authenticateToken, async (req, res) => {
    const userId = req.user?.userId || req.user?.id;
    
    if (!userId) {
        logger.error('userId отсутствует в токене', null, { user: req.user });
        return res.status(400).json({ error: 'Некорректный токен авторизации' });
    }
    
    logger.info('Получение колонок пользователя', { userId });
    
    try {
        const columns = await getCachedColumns(userId, async () => {
            return await dbAsync.all("SELECT * FROM columns WHERE user_id = ? ORDER BY position", [userId]);
        });
        
        // Если у пользователя нет колонок, создаем колонки по умолчанию
        if (columns.length === 0) {
            logger.info('У пользователя нет колонок, создание колонок по умолчанию', { userId });
            try {
                await createDefaultColumns(userId);
                // Повторно загружаем колонки
                const newColumns = await getCachedColumns(userId, async () => {
                    return await dbAsync.all("SELECT * FROM columns WHERE user_id = ? ORDER BY position", [userId]);
                });
                logger.success(`Найдено колонок: ${newColumns.length}`, { count: newColumns.length });
                return res.json(newColumns);
            } catch (defaultErr) {
                logger.error('Ошибка создания колонок по умолчанию', defaultErr, { userId });
                // Не возвращаем ошибку, просто возвращаем пустой массив
                return res.json([]);
            }
        }
        
        logger.success(`Найдено колонок: ${columns.length}`, { count: columns.length, cached: true });
        res.json(columns);
    } catch (err) {
        return handleDatabaseError(err, res, process.env.NODE_ENV === 'production');
    }
});

// Создать колонки по умолчанию для нового пользователя
async function createDefaultColumns(userId) {
    try {
        // Проверяем, существует ли пользователь
        const user = await dbAsync.get("SELECT id FROM users WHERE id = ?", [userId]);
        
        if (!user) {
            logger.error('Пользователь не найден при создании колонок по умолчанию', null, { userId });
            throw new Error(`Пользователь с ID ${userId} не найден`);
        }
        
        const defaultColumns = [
            { name: 'Лиды', position: 1 },
            { name: 'Квалификация', position: 2 },
            { name: 'Предложение', position: 3 },
            { name: 'Переговоры', position: 4 },
            { name: 'Согласование', position: 5 },
            { name: 'Закрыто', position: 6 }
        ];

        // Создаем все колонки параллельно
        const results = await Promise.all(
            defaultColumns.map(column =>
                dbAsync.run(
                    "INSERT INTO columns (name, position, user_id) VALUES (?, ?, ?)",
                    [column.name, column.position, userId]
                )
            )
        );

        logger.debug('Созданы колонки по умолчанию', { 
            count: results.length,
            userId 
        });

        invalidateColumnsCache(userId);
    } catch (error) {
        logger.error('Ошибка создания колонок по умолчанию', error, { userId });
        invalidateColumnsCache(userId);
        throw error;
    }
}

// Создать новую колонку
router.post('/', authenticateToken, strictLimiter, validateColumn, async (req, res) => {
    try {
        const userId = req.user?.userId || req.user?.id;
        const { name } = req.body;

        logger.info('Создание новой колонки', { name, userId });

        if (!userId) {
            logger.error('userId отсутствует в токене', null, { user: req.user });
            return res.status(400).json({ error: 'Некорректный токен авторизации' });
        }

        // Проверяем, существует ли пользователь
        const user = await dbAsync.get("SELECT id, username FROM users WHERE id = ?", [userId]);
        
        if (!user || !user.id) {
            logger.error('Пользователь не найден в БД', null, { 
                userId, 
                tokenUser: req.user,
                foundUser: user
            });
            return res.status(400).json({ 
                error: `Пользователь с ID ${userId} не найден в базе данных. Пожалуйста, войдите заново или создайте нового пользователя.` 
            });
        }

        // Получаем максимальную позицию для текущего пользователя
        const row = await dbAsync.get(
            "SELECT MAX(position) as max_position FROM columns WHERE user_id = ?",
            [userId]
        );

        const position = (row && row.max_position !== null) ? row.max_position + 1 : 1;

        // Создаем колонку
        const result = await dbAsync.run(
            "INSERT INTO columns (name, position, user_id) VALUES (?, ?, ?)",
            [name.trim(), position, userId]
        );

        logger.success('Колонка создана', { columnId: result.lastID, userId });

        // Инвалидируем кеш колонок пользователя
        invalidateColumnsCache(userId);

        // Получаем созданную колонку
        const column = await dbAsync.get(
            "SELECT * FROM columns WHERE id = ? AND user_id = ?",
            [result.lastID, userId]
        );

        res.status(201).json(column);
    } catch (error) {
        logger.error('Ошибка при создании колонки', error, { 
            userId: req.user?.userId,
            errorMessage: error.message,
            errorCode: error.code
        });

        // Обработка специфичных ошибок
        if (error.message && error.message.includes('no such column: user_id')) {
            return res.status(500).json({ 
                error: 'База данных не обновлена. Запустите миграцию: npm run migrate-columns-user-id' 
            });
        }

        return handleDatabaseError(error, res, process.env.NODE_ENV === 'production');
    }
});

// Обновить колонку
router.put('/:id', authenticateToken, strictLimiter, validateId, validateColumn, async (req, res) => {
    try {
        const userId = req.user?.userId || req.user?.id;
        const columnId = req.params.id;
        const { name } = req.body;

        if (!userId) {
            logger.error('userId отсутствует в токене', null, { user: req.user });
            return res.status(400).json({ error: 'Некорректный токен авторизации' });
        }

        logger.info('Обновление колонки', { columnId, userId });

        // Обновляем колонку
        const result = await dbAsync.run(
            "UPDATE columns SET name = ? WHERE id = ? AND user_id = ?",
            [name.trim(), columnId, userId]
        );

        if (result.changes === 0) {
            return res.status(404).json({ error: 'Колонка не найдена' });
        }

        logger.success('Колонка обновлена', { columnId, userId });

        // Инвалидируем кеш колонок пользователя
        invalidateColumnsCache(userId);

        // Получаем обновленную колонку
        const column = await dbAsync.get(
            "SELECT * FROM columns WHERE id = ? AND user_id = ?",
            [columnId, userId]
        );

        res.json(column);
    } catch (error) {
        logger.error('Ошибка при обновлении колонки', error, { columnId: req.params.id, userId: req.user?.userId });
        return handleDatabaseError(error, res, process.env.NODE_ENV === 'production');
    }
});

// Удалить колонку
router.delete('/:id', authenticateToken, strictLimiter, validateId, async (req, res) => {
    try {
        const userId = req.user?.userId || req.user?.id;
        const columnId = req.params.id;

        if (!userId) {
            logger.error('userId отсутствует в токене', null, { user: req.user });
            return res.status(400).json({ error: 'Некорректный токен авторизации' });
        }

        logger.info('Удаление колонки', { columnId, userId });

        // Проверяем, есть ли задачи в этой колонке у текущего пользователя
        const row = await dbAsync.get(
            "SELECT COUNT(*) as count FROM tickets WHERE column_id = ? AND user_id = ?",
            [columnId, userId]
        );

        if (row.count > 0) {
            logger.warn('Нельзя удалить колонку с задачами', { columnId, tasksCount: row.count, userId });
            return res.status(400).json({ 
                error: `Нельзя удалить колонку, содержащую ${row.count} задач(и)` 
            });
        }

        // Удаляем колонку
        const result = await dbAsync.run(
            "DELETE FROM columns WHERE id = ? AND user_id = ?",
            [columnId, userId]
        );

        if (result.changes === 0) {
            return res.status(404).json({ error: 'Колонка не найдена' });
        }

        logger.success('Колонка удалена', { columnId, userId });

        // Инвалидируем кеш колонок пользователя
        invalidateColumnsCache(userId);

        res.json({ message: 'Колонка успешно удалена' });
    } catch (error) {
        logger.error('Ошибка при удалении колонки', error, { columnId: req.params.id, userId: req.user?.userId });
        return handleDatabaseError(error, res, process.env.NODE_ENV === 'production');
    }
});

module.exports = router;