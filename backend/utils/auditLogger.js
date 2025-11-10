/**
 * Утилита для логирования изменений в audit_log
 * Отслеживает все изменения в системе для аудита
 */

const db = require('../config/database');
const { logger } = require('./logger');

/**
 * Логирование изменения в audit_log
 * @param {Object} params - Параметры аудита
 * @param {number} params.userId - ID пользователя
 * @param {string} params.entityType - Тип сущности (ticket, client, column)
 * @param {number} params.entityId - ID сущности
 * @param {string} params.action - Действие (CREATE, UPDATE, DELETE)
 * @param {Object} params.oldValues - Старые значения (для UPDATE)
 * @param {Object} params.newValues - Новые значения
 * @param {Object} params.request - Express request объект (опционально)
 */
function logAudit({
    userId,
    entityType,
    entityId,
    action,
    oldValues = null,
    newValues = null,
    request = null
}) {
    try {
        // Определяем измененные поля (для UPDATE)
        let changedFields = null;
        if (action === 'UPDATE' && oldValues && newValues) {
            changedFields = [];
            for (const key in newValues) {
                if (oldValues[key] !== newValues[key]) {
                    changedFields.push(key);
                }
            }
            changedFields = changedFields.length > 0 ? changedFields.join(',') : null;
        }

        // Извлекаем IP и User-Agent из request
        const ipAddress = request?.ip || request?.connection?.remoteAddress || null;
        const userAgent = request?.get?.('user-agent') || request?.headers?.['user-agent'] || null;

        // Сериализуем значения для хранения
        const oldValuesStr = oldValues ? JSON.stringify(oldValues) : null;
        const newValuesStr = newValues ? JSON.stringify(newValues) : null;

        // Вставляем запись в audit_log
        db.run(
            `INSERT INTO audit_log 
             (user_id, entity_type, entity_id, action, old_values, new_values, changed_fields, ip_address, user_agent)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [userId, entityType, entityId, action, oldValuesStr, newValuesStr, changedFields, ipAddress, userAgent],
            function(err) {
                if (err) {
                    // Логируем ошибку, но не прерываем выполнение основного кода
                    logger.error('Ошибка при записи в audit_log', err, {
                        userId,
                        entityType,
                        entityId,
                        action
                    });
                } else {
                    logger.debug('Запись добавлена в audit_log', {
                        auditId: this.lastID,
                        entityType,
                        entityId,
                        action
                    });
                }
            }
        );
    } catch (error) {
        // Не прерываем выполнение основного кода при ошибках аудита
        logger.error('Критическая ошибка в auditLogger', error, {
            userId,
            entityType,
            entityId,
            action
        });
    }
}

/**
 * Получить историю изменений для сущности
 * @param {number} userId - ID пользователя
 * @param {string} entityType - Тип сущности
 * @param {number} entityId - ID сущности (опционально)
 * @param {number} limit - Лимит записей
 * @param {number} offset - Смещение
 * @returns {Promise<Array>}
 */
function getAuditHistory(userId, entityType, entityId = null, limit = 50, offset = 0) {
    return new Promise((resolve, reject) => {
        let query = `
            SELECT * FROM audit_log 
            WHERE user_id = ? AND entity_type = ?
        `;
        const params = [userId, entityType];

        if (entityId) {
            query += ' AND entity_id = ?';
            params.push(entityId);
        }

        query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
        params.push(limit, offset);

        db.all(query, params, (err, rows) => {
            if (err) {
                logger.error('Ошибка при получении истории аудита', err, {
                    userId,
                    entityType,
                    entityId
                });
                return reject(err);
            }

            // Парсим JSON значения
            const parsedRows = rows.map(row => ({
                ...row,
                old_values: row.old_values ? JSON.parse(row.old_values) : null,
                new_values: row.new_values ? JSON.parse(row.new_values) : null,
                changed_fields: row.changed_fields ? row.changed_fields.split(',') : []
            }));

            resolve(parsedRows);
        });
    });
}

module.exports = {
    logAudit,
    getAuditHistory
};

