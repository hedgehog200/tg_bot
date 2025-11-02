const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { logger } = require('../utils/logger');

const dbPath = path.join(__dirname, '..', 'kanban.db');

logger.info('Подключение к базе данных', { dbPath });

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        logger.error('Ошибка подключения к базе данных', err, { dbPath });
    } else {
        logger.success('Подключение к базе данных установлено', { dbPath });
        
        // Включаем поддержку внешних ключей
        db.run("PRAGMA foreign_keys = ON", (err) => {
            if (err) {
                logger.error('Ошибка включения внешних ключей', err);
            } else {
                logger.success('Внешние ключи включены');
            }
        });
    }
});

module.exports = db;
