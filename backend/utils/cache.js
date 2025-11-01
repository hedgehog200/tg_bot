/**
 * In-memory кеш для данных, которые редко меняются
 * Используется для кеширования колонок и списков клиентов
 */

class SimpleCache {
    constructor() {
        this.cache = new Map();
        this.timestamps = new Map();
    }

    /**
     * Установить значение в кеш
     * @param {string} key - Ключ кеша
     * @param {any} value - Значение для кеширования
     * @param {number} ttl - Время жизни в миллисекундах (по умолчанию 5 минут)
     */
    set(key, value, ttl = 5 * 60 * 1000) {
        this.cache.set(key, value);
        this.timestamps.set(key, Date.now() + ttl);
    }

    /**
     * Получить значение из кеша
     * @param {string} key - Ключ кеша
     * @returns {any|null} - Значение или null если истекло время жизни
     */
    get(key) {
        const timestamp = this.timestamps.get(key);
        if (!timestamp || Date.now() > timestamp) {
            // Кеш истек
            this.cache.delete(key);
            this.timestamps.delete(key);
            return null;
        }
        return this.cache.get(key);
    }

    /**
     * Удалить значение из кеша
     * @param {string} key - Ключ кеша
     */
    delete(key) {
        this.cache.delete(key);
        this.timestamps.delete(key);
    }

    /**
     * Очистить весь кеш
     */
    clear() {
        this.cache.clear();
        this.timestamps.clear();
    }

    /**
     * Проверить существование ключа в кеше
     * @param {string} key - Ключ кеша
     * @returns {boolean}
     */
    has(key) {
        const value = this.get(key);
        return value !== null;
    }

    /**
     * Очистить истекшие записи
     */
    cleanup() {
        const now = Date.now();
        for (const [key, timestamp] of this.timestamps.entries()) {
            if (now > timestamp) {
                this.cache.delete(key);
                this.timestamps.delete(key);
            }
        }
    }
}

// Создаем глобальный экземпляр кеша
const cache = new SimpleCache();

// Автоматическая очистка истекших записей каждые 10 минут
setInterval(() => {
    cache.cleanup();
}, 10 * 60 * 1000);

/**
 * Кеширование колонок (TTL: 10 минут, т.к. колонки редко меняются)
 */
function getColumnsCacheKey(userId) {
    return `columns:user:${userId}`;
}
const COLUMNS_CACHE_TTL = 10 * 60 * 1000; // 10 минут

/**
 * Получить колонки из кеша или выполнить запрос
 * @param {number} userId - ID пользователя
 * @param {Function} fetchCallback - Функция для получения данных из БД
 * @returns {Promise<Array>}
 */
async function getCachedColumns(userId, fetchCallback) {
    const cacheKey = getColumnsCacheKey(userId);
    const cached = cache.get(cacheKey);
    if (cached) {
        return cached;
    }

    // fetchCallback теперь может быть async функцией или обычной функцией
    let columns;
    try {
        const result = fetchCallback();
        // Если результат - Promise, то это async функция
        if (result instanceof Promise) {
            columns = await result;
        } else {
            // Если не Promise, значит это callback функция, нужно обернуть в Promise
            columns = await new Promise((resolve, reject) => {
                fetchCallback((err, data) => {
                    if (err) {
                        reject(err);
                    } else {
                        resolve(data);
                    }
                });
            });
        }
    } catch (error) {
        throw error;
    }

    cache.set(cacheKey, columns, COLUMNS_CACHE_TTL);
    return columns;
}

/**
 * Инвалидировать кеш колонок пользователя (вызывать после создания/обновления/удаления)
 * @param {number} userId - ID пользователя
 */
function invalidateColumnsCache(userId) {
    if (userId) {
        cache.delete(getColumnsCacheKey(userId));
    } else {
        // Если userId не указан, очищаем все кеши колонок
        for (const key of cache.cache.keys()) {
            if (key.startsWith('columns:user:')) {
                cache.delete(key);
            }
        }
    }
}

/**
 * Кеширование списка клиентов пользователя (TTL: 2 минуты)
 */
function getClientsCacheKey(userId) {
    return `clients:user:${userId}`;
}

const CLIENTS_CACHE_TTL = 2 * 60 * 1000; // 2 минуты

/**
 * Получить клиентов из кеша или выполнить запрос
 * @param {number} userId - ID пользователя
 * @param {Function} fetchCallback - Функция для получения данных из БД
 * @returns {Promise<Array>}
 */
async function getCachedClients(userId, fetchCallback) {
    const cacheKey = getClientsCacheKey(userId);
    const cached = cache.get(cacheKey);
    if (cached) {
        return cached;
    }

    const clients = await new Promise((resolve, reject) => {
        fetchCallback((err, data) => {
            if (err) {
                reject(err);
            } else {
                resolve(data);
            }
        });
    });

    cache.set(cacheKey, clients, CLIENTS_CACHE_TTL);
    return clients;
}

/**
 * Инвалидировать кеш клиентов пользователя
 * @param {number} userId - ID пользователя
 */
function invalidateClientsCache(userId) {
    if (userId) {
        cache.delete(getClientsCacheKey(userId));
    } else {
        // Если userId не указан, очищаем все кеши клиентов
        for (const key of cache.cache.keys()) {
            if (key.startsWith('clients:user:')) {
                cache.delete(key);
            }
        }
    }
}

module.exports = {
    cache,
    getCachedColumns,
    invalidateColumnsCache,
    getCachedClients,
    invalidateClientsCache
};

