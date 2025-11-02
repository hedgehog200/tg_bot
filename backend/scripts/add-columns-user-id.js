/**
 * Миграция: Добавление user_id в таблицу columns
 * Позволяет каждому пользователю иметь свои колонки
 */

const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { logger } = require('../utils/logger');

const dbPath = path.join(__dirname, '..', 'kanban.db');

logger.info('🔄 Начало миграции: добавление user_id в таблицу columns');

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        logger.error('Ошибка подключения к БД', err);
        process.exit(1);
    }
    
    logger.info('✅ Подключение к БД установлено');
    
    db.serialize(() => {
        // Проверяем, существует ли уже поле user_id
        db.get("PRAGMA table_info(columns)", (err, rows) => {
            if (err) {
                logger.error('Ошибка проверки структуры таблицы', err);
                db.close();
                process.exit(1);
            }
        });
        
        db.all("PRAGMA table_info(columns)", (err, columns) => {
            if (err) {
                logger.error('Ошибка получения информации о таблице', err);
                db.close();
                process.exit(1);
            }
            
            const hasUserId = columns.some(col => col.name === 'user_id');
            
            if (hasUserId) {
                logger.info('✅ Поле user_id уже существует в таблице columns');
                db.close();
                process.exit(0);
            }
            
            logger.info('📝 Добавление поля user_id в таблицу columns...');
            
            // Создаем новую таблицу с user_id
            db.run(`
                CREATE TABLE columns_new (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    position INTEGER NOT NULL,
                    user_id INTEGER NOT NULL,
                    FOREIGN KEY (user_id) REFERENCES users (id)
                )
            `, (err) => {
                if (err) {
                    logger.error('Ошибка создания новой таблицы columns', err);
                    db.close();
                    process.exit(1);
                }
                
                logger.info('✅ Новая таблица columns_new создана');
                
                // Копируем существующие данные, назначая их первому пользователю (или NULL)
                // Если есть пользователи, назначаем колонки первому
                db.get("SELECT id FROM users ORDER BY id LIMIT 1", (err, firstUser) => {
                    if (err || !firstUser) {
                        logger.warn('⚠️ Пользователи не найдены, колонки будут без user_id');
                        // Если нет пользователей, оставляем NULL (не рекомендуется, но для совместимости)
                        db.run(`
                            INSERT INTO columns_new (id, name, position, user_id)
                            SELECT id, name, position, NULL FROM columns
                        `, (err) => {
                            if (err) {
                                logger.error('Ошибка копирования данных', err);
                                db.close();
                                process.exit(1);
                            }
                            
                            logger.info('✅ Данные скопированы (без user_id)');
                            finishMigration();
                        });
                    } else {
                        // Назначаем все существующие колонки первому пользователю
                        db.run(`
                            INSERT INTO columns_new (id, name, position, user_id)
                            SELECT id, name, position, ? FROM columns
                        `, [firstUser.id], function(err) {
                            if (err) {
                                logger.error('Ошибка копирования данных', err);
                                db.close();
                                process.exit(1);
                            }
                            
                            logger.info(`✅ Данные скопированы и назначены пользователю ID: ${firstUser.id}`);
                            finishMigration();
                        });
                    }
                });
            });
        });
        
        function finishMigration() {
            // Удаляем старую таблицу
            db.run("DROP TABLE columns", (err) => {
                if (err) {
                    logger.error('Ошибка удаления старой таблицы', err);
                    db.close();
                    process.exit(1);
                }
                
                logger.info('✅ Старая таблица columns удалена');
                
                // Переименовываем новую таблицу
                db.run("ALTER TABLE columns_new RENAME TO columns", (err) => {
                    if (err) {
                        logger.error('Ошибка переименования таблицы', err);
                        db.close();
                        process.exit(1);
                    }
                    
                    logger.info('✅ Таблица columns переименована');
                    
                    // Создаем индекс для user_id
                    db.run("CREATE INDEX IF NOT EXISTS idx_columns_user_id ON columns(user_id)", (err) => {
                        if (err) {
                            logger.warn('⚠️ Ошибка создания индекса (не критично)', err);
                        } else {
                            logger.info('✅ Индекс idx_columns_user_id создан');
                        }
                        
                        logger.success('🎉 Миграция завершена успешно!');
                        db.close();
                        process.exit(0);
                    });
                });
            });
        }
    });
});

