
const { logger } = require('./logger');
const fs = require('fs');
const path = require('path');

const securityLogsDir = path.join(__dirname, '../../logs/security');
if (!fs.existsSync(securityLogsDir)) {
    fs.mkdirSync(securityLogsDir, { recursive: true });
}

const SECURITY_LOG_FILE = path.join(securityLogsDir, 'security.log');

function isSuspiciousRequest(req) {
    const suspiciousPatterns = {
        sqlInjection: /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\b|--|;|'|"|`)/i,
        xss: /(<script|javascript:|onerror=|onload=|eval\(|alert\(|document\.cookie)/i,
        pathTraversal: /\.\.\/|\.\.\\|\.\.%2F|\.\.%5C/i,
        commandInjection: /(\||&|;|`|\$\(|<\?|%0A|%0D)/i,
        excessiveLength: (body) => {
            if (body && typeof body === 'object') {
                const bodyStr = JSON.stringify(body);
                return bodyStr.length > 10000;
            }
            return false;
        },
        multipleFailures: (req) => {
            return false;
        }
    };
    if (suspiciousPatterns.sqlInjection.test(req.path) ||
        suspiciousPatterns.xss.test(req.path) ||
        suspiciousPatterns.pathTraversal.test(req.path) ||
        suspiciousPatterns.commandInjection.test(req.path)) {
        return { suspicious: true, reason: 'Подозрительные символы в URL', pattern: 'url' };
    }

    // Проверяем query параметры
    const queryStr = JSON.stringify(req.query);
    if (suspiciousPatterns.sqlInjection.test(queryStr) ||
        suspiciousPatterns.xss.test(queryStr) ||
        suspiciousPatterns.pathTraversal.test(queryStr)) {
        return { suspicious: true, reason: 'Подозрительные символы в query параметрах', pattern: 'query' };
    }

    // Проверяем body
    if (req.body) {
        const bodyStr = JSON.stringify(req.body);
        if (suspiciousPatterns.sqlInjection.test(bodyStr) ||
            suspiciousPatterns.xss.test(bodyStr) ||
            suspiciousPatterns.pathTraversal.test(bodyStr) ||
            suspiciousPatterns.commandInjection.test(bodyStr)) {
            return { suspicious: true, reason: 'Подозрительные символы в body', pattern: 'body' };
        }
        if (suspiciousPatterns.excessiveLength(req.body)) {
            return { suspicious: true, reason: 'Чрезмерно длинный запрос', pattern: 'length' };
        }
    }

    return { suspicious: false };
}

function logSuspiciousRequest(req, reason, additionalData = {}) {
    const timestamp = new Date().toISOString();
    const logData = {
        timestamp,
        method: req.method,
        path: req.path,
        ip: req.ip || req.connection.remoteAddress || req.headers['x-forwarded-for'],
        userAgent: req.get('user-agent'),
        userId: req.user?.userId || req.user?.id || 'anonymous',
        reason,
        ...additionalData
    };

    logger.warn('🚨 Подозрительный запрос обнаружен', logData);
    try {
        const logLine = `[${timestamp}] SUSPICIOUS: ${JSON.stringify(logData)}\n`;
        fs.appendFileSync(SECURITY_LOG_FILE, logLine, 'utf8');
    } catch (error) {
        console.error('Ошибка записи в security log:', error);
    }

    return logData;
}

function securityMiddleware(req, res, next) {
    const suspiciousCheck = isSuspiciousRequest(req);
    
    if (suspiciousCheck.suspicious) {
        logSuspiciousRequest(req, suspiciousCheck.reason, {
            pattern: suspiciousCheck.pattern,
            detected: true
        });
        
        if (process.env.NODE_ENV === 'production') {
            return res.status(400).json({
                error: 'Недопустимый запрос',
                message: 'Запрос содержит подозрительные данные'
            });
        }
    }
    
    next();
}

function logUnauthorizedAccess(req, reason) {
    logSuspiciousRequest(req, `Несанкционированный доступ: ${reason}`, {
        type: 'unauthorized',
        severity: 'high'
    });
}

function logMultipleFailures(req, count, endpoint) {
    if (count >= 5) {
        logSuspiciousRequest(req, `Множественные неудачные попытки (${count})`, {
            type: 'multiple_failures',
            count,
            endpoint,
            severity: 'medium'
        });
    }
}

function logRateLimitExceeded(req) {
    logSuspiciousRequest(req, 'Превышен rate limit', {
        type: 'rate_limit_exceeded',
        severity: 'medium'
    });
}

module.exports = {
    isSuspiciousRequest,
    logSuspiciousRequest,
    securityMiddleware,
    logUnauthorizedAccess,
    logMultipleFailures,
    logRateLimitExceeded
};

