/**
 * Утилита для безопасного логирования
 * Убирает чувствительные данные из логов
 * Поддерживает логирование в файлы с ротацией
 */

const fs = require('fs');
const path = require('path');

// Создаем директорию для логов если не существует
const logsDir = path.join(__dirname, '../../logs');
if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
}

// Константы для ротации логов
const MAX_LOG_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_LOG_FILES = 5; // Хранить до 5 файлов
const LOG_FILE_PATH = path.join(logsDir, 'app.log');

/**
 * Маскирует чувствительные данные в объекте
 */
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
        
        // Проверяем, является ли поле чувствительным
        if (sensitiveFields.some(field => lowerKey.includes(field))) {
            sanitized[key] = '[REDACTED]';
        } else if (typeof sanitized[key] === 'object' && sanitized[key] !== null) {
            // Рекурсивно обрабатываем вложенные объекты
            sanitized[key] = sanitizeLogData(sanitized[key]);
        }
    }

    return sanitized;
}

/**
 * Ротация логов: переименовывает старые файлы и создает новый
 */
function rotateLogs() {
    try {
        // Проверяем размер текущего файла
        if (fs.existsSync(LOG_FILE_PATH)) {
            const stats = fs.statSync(LOG_FILE_PATH);
            if (stats.size >= MAX_LOG_FILE_SIZE) {
                // Удаляем самый старый файл
                const oldestFile = path.join(logsDir, `app.${MAX_LOG_FILES}.log`);
                if (fs.existsSync(oldestFile)) {
                    fs.unlinkSync(oldestFile);
                }

                // Переименовываем существующие файлы
                for (let i = MAX_LOG_FILES - 1; i >= 1; i--) {
                    const oldFile = path.join(logsDir, `app.${i}.log`);
                    const newFile = path.join(logsDir, `app.${i + 1}.log`);
                    if (fs.existsSync(oldFile)) {
                        fs.renameSync(oldFile, newFile);
                    }
                }

                // Переименовываем текущий файл
                const firstBackup = path.join(logsDir, 'app.1.log');
                fs.renameSync(LOG_FILE_PATH, firstBackup);
            }
        }
    } catch (error) {
        console.error('Ошибка при ротации логов:', error);
    }
}

/**
 * Запись в файл с ротацией
 */
function writeToFile(level, message, data = {}) {
    try {
        // Проверяем и выполняем ротацию если нужно
        rotateLogs();

        const timestamp = new Date().toISOString();
        const sanitizedData = sanitizeLogData(data);
        const dataStr = Object.keys(sanitizedData).length > 0 
            ? ` ${JSON.stringify(sanitizedData)}` 
            : '';
        
        const logLine = `[${timestamp}] [${level}] ${message}${dataStr}\n`;

        // Записываем в файл асинхронно
        fs.appendFileSync(LOG_FILE_PATH, logLine, 'utf8');
    } catch (error) {
        // Если не удалось записать в файл, выводим в консоль
        console.error('Ошибка записи в лог-файл:', error);
    }
}

/**
 * Безопасное логирование запроса (без чувствительных данных)
 */
function logRequest(req) {
    const logData = {
        method: req.method,
        path: req.path,
        ip: req.ip || req.connection.remoteAddress,
        userAgent: req.get('user-agent'),
        timestamp: new Date().toISOString()
    };

    // Добавляем body только если это не содержит чувствительных данных
    if (req.body && Object.keys(req.body).length > 0) {
        logData.body = sanitizeLogData(req.body);
    }

    return logData;
}

/**
 * Безопасное логирование ошибки
 */
function logError(error, context = {}) {
    return {
        message: error.message || 'Unknown error',
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
        code: error.code,
        context: sanitizeLogData(context),
        timestamp: new Date().toISOString()
    };
}

/**
 * Безопасный console.log с санитизацией
 */
function safeLog(level, message, data = {}) {
    const sanitizedData = sanitizeLogData(data);
    const timestamp = new Date().toISOString();
    
    // Логируем в консоль
    const levelUpper = level.toUpperCase();
    const consoleMethod = levelUpper === 'ERROR' ? 'error' : levelUpper === 'WARN' ? 'warn' : 'log';
    console[consoleMethod](`[${timestamp}] [${level}] ${message}`, sanitizedData);

    // Логируем в файл (если включено)
    const enableFileLogging = process.env.ENABLE_FILE_LOGGING !== 'false';
    if (enableFileLogging) {
        writeToFile(level, message, sanitizedData);
    }
}

/**
 * Логгер с уровнями логирования
 */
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

