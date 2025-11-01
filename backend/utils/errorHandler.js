/**
 * Обработчик ошибок для security
 */

const { logger } = require('./logger');

// Обработка ошибок на основе окружения
function getErrorMessage(err, isProduction = false) {
    if (isProduction) {
        // В production не показываем детали
        return 'Внутренняя ошибка сервера';
    }
    // В development показываем детали для отладки
    return err.message || 'Ошибка сервера';
}

// Обработка ошибок базы данных
function handleDatabaseError(err, res, isProduction = false) {
    logger.error('Ошибка базы данных', err, { code: err.code || 'unknown' });

    // Сообщения для пользователя
    if (err.code === 'SQLITE_CONSTRAINT') {
        return res.status(400).json({ 
            error: 'Нарушение ограничений базы данных' 
        });
    }

    return res.status(500).json({ 
        error: getErrorMessage(err, isProduction) 
    });
}

// Обработка валидации
function handleValidationError(errors, res) {
    return res.status(400).json({ 
        error: errors.join(', ') 
    });
}

// Общий обработчик ошибок
function errorHandler(err, req, res, next) {
    const isProduction = process.env.NODE_ENV === 'production';

    logger.error('Ошибка в обработчике запроса', err, {
        path: req.path,
        method: req.method
    });

    if (err.name === 'ValidationError') {
        return res.status(400).json({ 
            error: getErrorMessage(err, isProduction) 
        });
    }

    if (err.name === 'UnauthorizedError') {
        return res.status(401).json({ 
            error: 'Не авторизован' 
        });
    }

    res.status(err.status || 500).json({ 
        error: getErrorMessage(err, isProduction) 
    });
}

module.exports = {
    getErrorMessage,
    handleDatabaseError,
    handleValidationError,
    errorHandler
};

