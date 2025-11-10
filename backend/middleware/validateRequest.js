/**
 * Middleware для валидации запросов
 * DEPRECATED: Используйте validators.js с express-validator
 * Этот файл сохранен для обратной совместимости
 */

const { 
    validateTask: validateTaskOld, 
    validateClient: validateClientOld, 
    validateRegistration: validateRegistrationOld,
    validateColumn: validateColumnOld,
    sanitizeInput 
} = require('../utils/validation');

// Импортируем новые валидаторы
const {
    validateTask,
    validateClient,
    validateRegistration,
    validateColumn,
    validateId,
    validateMoveTask,
    validateSearchQuery
} = require('./validators');

/**
 * Валидация данных задачи
 */
function validateTaskData(req, res, next) {
    const errors = validateTask(
        req.body.title,
        req.body.description || '',
        req.body.column_id,
        req.body.client_id || null,
        req.body.amount || 0
    );

    if (errors.length > 0) {
        return res.status(400).json({ error: errors.join(', ') });
    }

    // Санитизация
    if (req.body.title) req.body.title = sanitizeInput(req.body.title);
    if (req.body.description) req.body.description = sanitizeInput(req.body.description);

    next();
}

/**
 * Валидация данных клиента
 */
function validateClientData(req, res, next) {
    const errors = validateClient(
        req.body.name,
        req.body.email || '',
        req.body.phone || '',
        req.body.company || ''
    );

    if (errors.length > 0) {
        return res.status(400).json({ error: errors.join(', ') });
    }

    // Санитизация (email НЕ escape-им, только нормализуем)
    if (req.body.name) req.body.name = sanitizeInput(req.body.name);
    if (req.body.email) req.body.email = req.body.email.trim().toLowerCase(); // Email только нормализуем
    if (req.body.phone) req.body.phone = sanitizeInput(req.body.phone);
    if (req.body.company) req.body.company = sanitizeInput(req.body.company);

    next();
}

/**
 * Валидация данных регистрации
 */
function validateRegistrationData(req, res, next) {
    const errors = validateRegistration(
        req.body.username,
        req.body.password
    );

    if (errors.length > 0) {
        return res.status(400).json({ error: errors.join(', ') });
    }

    // Санитизация
    if (req.body.username) req.body.username = sanitizeInput(req.body.username);

    next();
}

/**
 * Валидация данных колонки
 */
function validateColumnData(req, res, next) {
    const errors = validateColumn(req.body.name);

    if (errors.length > 0) {
        return res.status(400).json({ error: errors.join(', ') });
    }

    // Санитизация
    if (req.body.name) req.body.name = sanitizeInput(req.body.name);

    next();
}

/**
 * Валидация ID в параметрах
 */
function validateIdParam(req, res, next) {
    const id = parseInt(req.params.id);
    
    if (isNaN(id) || id <= 0) {
        return res.status(400).json({ error: 'Некорректный ID' });
    }

    req.params.id = id;
    next();
}

// Старые функции для обратной совместимости
const validateTaskDataOld = (req, res, next) => {
    const errors = validateTaskOld(
        req.body.title,
        req.body.description || '',
        req.body.column_id,
        req.body.client_id || null,
        req.body.amount || 0
    );

    if (errors.length > 0) {
        return res.status(400).json({ error: errors.join(', ') });
    }

    if (req.body.title) req.body.title = sanitizeInput(req.body.title);
    if (req.body.description) req.body.description = sanitizeInput(req.body.description);

    next();
};

const validateClientDataOld = (req, res, next) => {
    const errors = validateClientOld(
        req.body.name,
        req.body.email || '',
        req.body.phone || '',
        req.body.company || ''
    );

    if (errors.length > 0) {
        return res.status(400).json({ error: errors.join(', ') });
    }

    if (req.body.name) req.body.name = sanitizeInput(req.body.name);
    if (req.body.email) req.body.email = req.body.email.trim().toLowerCase();
    if (req.body.phone) req.body.phone = sanitizeInput(req.body.phone);
    if (req.body.company) req.body.company = sanitizeInput(req.body.company);

    next();
};

const validateRegistrationDataOld = (req, res, next) => {
    const errors = validateRegistrationOld(
        req.body.username,
        req.body.password
    );

    if (errors.length > 0) {
        return res.status(400).json({ error: errors.join(', ') });
    }

    if (req.body.username) req.body.username = sanitizeInput(req.body.username);

    next();
};

const validateColumnDataOld = (req, res, next) => {
    const errors = validateColumnOld(req.body.name);

    if (errors.length > 0) {
        return res.status(400).json({ error: errors.join(', ') });
    }

    if (req.body.name) req.body.name = sanitizeInput(req.body.name);

    next();
};

const validateIdParamOld = (req, res, next) => {
    const id = parseInt(req.params.id);
    
    if (isNaN(id) || id <= 0) {
        return res.status(400).json({ error: 'Некорректный ID' });
    }

    req.params.id = id;
    next();
};

// Экспортируем новые валидаторы (express-validator) как основные
module.exports = {
    // Новые валидаторы (express-validator) - использовать эти!
    validateTask,
    validateClient,
    validateRegistration,
    validateColumn,
    validateId,
    validateMoveTask,
    validateSearchQuery,
    
    // Старые валидаторы для обратной совместимости (DEPRECATED)
    validateTaskData: validateTaskDataOld,
    validateClientData: validateClientDataOld,
    validateRegistrationData: validateRegistrationDataOld,
    validateColumnData: validateColumnDataOld,
    validateIdParam: validateIdParamOld
};

