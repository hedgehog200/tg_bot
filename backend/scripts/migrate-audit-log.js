#!/usr/bin/env node
/**
 * Миграция: Добавление таблицы audit_log для истории изменений
 * 
 * Запуск: node migrate-audit-log.js
 */

const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const db = require('../config/database');
const { logger } = require('../utils/logger');

logger.info('Начало миграции: добавление таблицы audit_log');

db.serialize(() => {
    // Создаем таблицу audit_log
    db.run(`
        CREATE TABLE IF NOT EXISTS audit_log (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            entity_type TEXT NOT NULL,
            entity_id INTEGER NOT NULL,
            action TEXT NOT NULL,
            old_values TEXT,
            new_values TEXT,
            changed_fields TEXT,
            ip_address TEXT,
            user_agent TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id)
        )
    `, (err) => {
        if (err) {
            logger.error('Ошибка создания таблицы audit_log', err);
            process.exit(1);
        } else {
            logger.success('Таблица audit_log создана');
        }
    });

    // Создаем индексы для быстрого поиска
    db.run(`
        CREATE INDEX IF NOT EXISTS idx_audit_log_user_id ON audit_log(user_id)
    `, (err) => {
        if (err) {
            logger.error('Ошибка создания индекса idx_audit_log_user_id', err);
        } else {
            logger.success('Индекс idx_audit_log_user_id создан');
        }
    });

    db.run(`
        CREATE INDEX IF NOT EXISTS idx_audit_log_entity ON audit_log(entity_type, entity_id)
    `, (err) => {
        if (err) {
            logger.error('Ошибка создания индекса idx_audit_log_entity', err);
        } else {
            logger.success('Индекс idx_audit_log_entity создан');
        }
    });

    db.run(`
        CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON audit_log(created_at)
    `, (err) => {
        if (err) {
            logger.error('Ошибка создания индекса idx_audit_log_created_at', err);
        } else {
            logger.success('Индекс idx_audit_log_created_at создан');
        }
    });

    // Закрываем соединение через секунду
    setTimeout(() => {
        db.close((err) => {
            if (err) {
                logger.error('Ошибка закрытия базы данных', err);
                process.exit(1);
            } else {
                logger.success('Миграция audit_log завершена успешно');
                process.exit(0);
            }
        });
    }, 1000);
});

