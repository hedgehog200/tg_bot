import { ENV } from '../core/config.js';

// Уровни логирования

const LOG_LEVELS = {
    DEBUG: 0,
    INFO: 1,
    WARN: 2,
    ERROR: 3,
    CRITICAL: 4
};

const MIN_LOG_LEVEL = ENV.isDevelopment ? LOG_LEVELS.DEBUG : LOG_LEVELS.ERROR;

// Утилиты

function shouldLog(level) {
    return level >= MIN_LOG_LEVEL;
}

function formatMessage(level, message, data = {}) {
    const timestamp = new Date().toISOString();
    const levelName = Object.keys(LOG_LEVELS).find(key => LOG_LEVELS[key] === level);
    
    let logMessage = `[${timestamp}] [${levelName}] ${message}`;
    
    if (data && Object.keys(data).length > 0) {
        try {
            const dataStr = JSON.stringify(data, null, ENV.isDevelopment ? 2 : 0);
            logMessage += ` ${dataStr}`;
        } catch (e) {
            logMessage += ` [Ошибка сериализации данных]`;
        }
    }
    
    return logMessage;
}

function sanitizeData(data) {
    if (!data || typeof data !== 'object') {
        return data;
    }

    const sensitiveFields = [
        'password',
        'token',
        'jwt',
        'secret',
        'authorization',
        'cookie',
        'creditCard',
        'cvv',
        'ssn'
    ];

    const sanitized = Array.isArray(data) ? [...data] : { ...data };

    for (const key in sanitized) {
        const lowerKey = key.toLowerCase();
        
        if (sensitiveFields.some(field => lowerKey.includes(field))) {
            sanitized[key] = '[REDACTED]';
        } else if (typeof sanitized[key] === 'object' && sanitized[key] !== null) {
            sanitized[key] = sanitizeData(sanitized[key]);
        }
    }

    return sanitized;
}

async function sendToServer(level, message, data = {}) {
    if (!ENV.isProduction || level < LOG_LEVELS.ERROR) {
        return;
    }

    try {
        await fetch('/api/logs', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                level,
                message,
                data: sanitizeData(data),
                timestamp: new Date().toISOString(),
                userAgent: navigator.userAgent,
                url: window.location.href
            })
        });
    } catch (error) {
    }
}

// Логгер

export const logger = {
    debug: (message, data = {}) => {
        if (shouldLog(LOG_LEVELS.DEBUG)) {
            const formatted = formatMessage(LOG_LEVELS.DEBUG, message, sanitizeData(data));
            console.debug(formatted);
        }
    },

    info: (message, data = {}) => {
        if (shouldLog(LOG_LEVELS.INFO)) {
            const formatted = formatMessage(LOG_LEVELS.INFO, message, sanitizeData(data));
            console.info(formatted);
        }
    },

    warn: (message, data = {}) => {
        if (shouldLog(LOG_LEVELS.WARN)) {
            const formatted = formatMessage(LOG_LEVELS.WARN, message, sanitizeData(data));
            console.warn(formatted);
        }
    },

    error: (message, error = null, data = {}) => {
        if (shouldLog(LOG_LEVELS.ERROR)) {
            const errorData = {
                ...data,
                ...(error && {
                    errorMessage: error.message,
                    errorStack: ENV.isDevelopment ? error.stack : undefined,
                    errorName: error.name
                })
            };
            
            const formatted = formatMessage(LOG_LEVELS.ERROR, message, sanitizeData(errorData));
            console.error(formatted);
            sendToServer(LOG_LEVELS.ERROR, message, errorData);
        }
    },

    critical: (message, error = null, data = {}) => {
        if (shouldLog(LOG_LEVELS.CRITICAL)) {
            const errorData = {
                ...data,
                ...(error && {
                    errorMessage: error.message,
                    errorStack: ENV.isDevelopment ? error.stack : undefined,
                    errorName: error.name
                })
            };
            
            const formatted = formatMessage(LOG_LEVELS.CRITICAL, message, sanitizeData(errorData));
            console.error(formatted);
            sendToServer(LOG_LEVELS.CRITICAL, message, errorData);
        }
    },

    success: (message, data = {}) => {
        if (shouldLog(LOG_LEVELS.INFO)) {
            const formatted = formatMessage(LOG_LEVELS.INFO, `✅ ${message}`, sanitizeData(data));
            console.log(formatted);
        }
    }
};

export { LOG_LEVELS };

