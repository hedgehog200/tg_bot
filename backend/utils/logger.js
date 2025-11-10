const fs = require('fs');
const path = require('path');

// Инициализация

const logsDir = path.join(__dirname, '../../logs');
if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
}

const MAX_LOG_FILE_SIZE = 10 * 1024 * 1024;
const MAX_LOG_FILES = 5;
const LOG_FILE_PATH = path.join(logsDir, 'app.log');

// Утилиты

function sanitizeLogData(data) {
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
            sanitized[key] = sanitizeLogData(sanitized[key]);
        }
    }

    return sanitized;
}

function rotateLogs() {
    try {
        if (fs.existsSync(LOG_FILE_PATH)) {
            const stats = fs.statSync(LOG_FILE_PATH);
            if (stats.size >= MAX_LOG_FILE_SIZE) {
                const oldestFile = path.join(logsDir, `app.${MAX_LOG_FILES}.log`);
                if (fs.existsSync(oldestFile)) {
                    fs.unlinkSync(oldestFile);
                }

                for (let i = MAX_LOG_FILES - 1; i >= 1; i--) {
                    const oldFile = path.join(logsDir, `app.${i}.log`);
                    const newFile = path.join(logsDir, `app.${i + 1}.log`);
                    if (fs.existsSync(oldFile)) {
                        fs.renameSync(oldFile, newFile);
                    }
                }

                const firstBackup = path.join(logsDir, 'app.1.log');
                fs.renameSync(LOG_FILE_PATH, firstBackup);
            }
        }
    } catch (error) {
        console.error('Ошибка при ротации логов:', error);
    }
}

function writeToFile(level, message, data = {}) {
    try {
        rotateLogs();

        const timestamp = new Date().toISOString();
        const sanitizedData = sanitizeLogData(data);
        const dataStr = Object.keys(sanitizedData).length > 0 
            ? ` ${JSON.stringify(sanitizedData)}` 
            : '';
        
        const logLine = `[${timestamp}] [${level}] ${message}${dataStr}\n`;

        fs.appendFileSync(LOG_FILE_PATH, logLine, 'utf8');
    } catch (error) {
        console.error('Ошибка записи в лог-файл:', error);
    }
}

function logRequest(req) {
    const logData = {
        method: req.method,
        path: req.path,
        ip: req.ip || req.connection.remoteAddress,
        userAgent: req.get('user-agent'),
        timestamp: new Date().toISOString()
    };

    if (req.body && Object.keys(req.body).length > 0) {
        logData.body = sanitizeLogData(req.body);
    }

    return logData;
}

function logError(error, context = {}) {
    return {
        message: error.message || 'Unknown error',
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
        code: error.code,
        context: sanitizeLogData(context),
        timestamp: new Date().toISOString()
    };
}

function safeLog(level, message, data = {}) {
    const sanitizedData = sanitizeLogData(data);
    const timestamp = new Date().toISOString();
    
    const enableFileLogging = process.env.ENABLE_FILE_LOGGING !== 'false';
    if (enableFileLogging) {
        writeToFile(level, message, sanitizedData);
    }
}

// Логгер

const logger = {
    info: (message, data = {}) => {
        safeLog('INFO', message, data);
    },
    
    error: (message, error = null, data = {}) => {
        const logData = {
            ...data,
            ...(error && logError(error, data))
        };
        safeLog('ERROR', message, logData);
    },
    
    warn: (message, data = {}) => {
        safeLog('WARN', message, data);
    },
    
    debug: (message, data = {}) => {
        // Debug логи только в development
        if (process.env.NODE_ENV !== 'production') {
            safeLog('DEBUG', message, data);
        }
    },
    
    success: (message, data = {}) => {
        safeLog('SUCCESS', message, data);
    }
};

module.exports = {
    sanitizeLogData,
    logRequest,
    logError,
    safeLog,
    logger
};

