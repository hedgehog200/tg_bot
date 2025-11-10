const rateLimit = require('express-rate-limit');

const apiLimiter = rateLimit({
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
    message: { 
        error: 'Слишком много запросов. Попробуйте позже через 15 минут.' 
    },
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => {
        return req.path === '/api/health' || req.path === '/api/test' || req.path === '/api/auth/test';
    }
});

const strictLimiter = rateLimit({
    windowMs: parseInt(process.env.STRICT_RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
    max: parseInt(process.env.STRICT_RATE_LIMIT_MAX_REQUESTS) || 50,
    message: { 
        error: 'Слишком много операций изменения. Попробуйте позже.' 
    },
    standardHeaders: true,
    legacyHeaders: false
});

const dashboardLimiter = rateLimit({
    windowMs: parseInt(process.env.DASHBOARD_RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
    max: parseInt(process.env.DASHBOARD_RATE_LIMIT_MAX_REQUESTS) || 30,
    message: { 
        error: 'Слишком много запросов к дашборду. Попробуйте позже.' 
    },
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: false,
    skipFailedRequests: false
});

module.exports = {
    apiLimiter,
    strictLimiter,
    dashboardLimiter
};

