/**
 * Общий rate limiter для всех API эндпоинтов
 * Защищает от DDoS атак и злоупотреблений
 */

const rateLimit = require('express-rate-limit');

// Общий rate limiter для всех API запросов
const apiLimiter = rateLimit({
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 минут по умолчанию
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100, // максимум 100 запросов за окно
    message: { 
        error: 'Слишком много запросов. Попробуйте позже через 15 минут.' 
    },
    standardHeaders: true, // Возвращает информацию о лимитах в заголовках `RateLimit-*`
    legacyHeaders: false, // Отключает заголовки `X-RateLimit-*`
    skip: (req) => {
        // Пропускаем health check и test endpoints
        return req.path === '/api/health' || req.path === '/api/test' || req.path === '/api/auth/test';
    }
});

// Строгий rate limiter для операций изменения данных
const strictLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 минут
    max: 50, // максимум 50 операций
    message: { 
        error: 'Слишком много операций изменения. Попробуйте позже.' 
    },
    standardHeaders: true,
    legacyHeaders: false
});

module.exports = {
    apiLimiter,
    strictLimiter
};

