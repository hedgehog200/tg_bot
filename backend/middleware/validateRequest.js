/**
 * Middleware для валидации запросов
 */

const { 
    validateTask, 
    validateClient, 
    validateRegistration,
    validateColumn,
    sanitizeInput 
} = require('../utils/validation');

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

    // Санитизация
    if (req.body.name) req.body.name = sanitizeInput(req.body.name);
    if (req.body.email) req.body.email = sanitizeInput(req.body.email);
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

module.exports = {
    validateTaskData,
    validateClientData,
    validateRegistrationData,
    validateColumnData,
    validateIdParam
};

