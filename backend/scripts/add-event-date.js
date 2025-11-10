/**
 * Миграция: Добавление поля event_date в таблицу tickets
 * Для календаря встреч
 */

const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, '../kanban.db');

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('❌ Ошибка подключения к БД:', err);
        process.exit(1);
    }
    console.log('✅ Подключение к БД установлено');
});

db.serialize(() => {
    // Проверяем, существует ли уже поле
    db.get("PRAGMA table_info(tickets)", (err, rows) => {
        if (err) {
            console.error('❌ Ошибка проверки структуры таблицы:', err);
            db.close();
            return;
        }
    });

    // Добавляем поле event_date если его нет
    db.run(`
        ALTER TABLE tickets 
        ADD COLUMN event_date DATETIME
    `, (err) => {
        if (err) {
            if (err.message.includes('duplicate column')) {
                console.log('✅ Поле event_date уже существует');
            } else {
                console.error('❌ Ошибка добавления поля event_date:', err);
            }
        } else {
            console.log('✅ Поле event_date успешно добавлено');
        }
        
        db.close((err) => {
            if (err) {
                console.error('❌ Ошибка закрытия БД:', err);
            } else {
                console.log('✅ Миграция завершена');
            }
        });
    });
});

