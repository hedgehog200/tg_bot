const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'kanban.db');

console.log('🗄️ Подключение к базе данных:', dbPath);

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('❌ Ошибка подключения к базе данных:', err);
    } else {
        console.log('✅ Подключение к базе данных установлено');
        
        // Включаем поддержку внешних ключей
        db.run("PRAGMA foreign_keys = ON", (err) => {
            if (err) {
                console.error('❌ Ошибка включения внешних ключей:', err);
            } else {
                console.log('✅ Внешние ключи включены');
            }
        });
    }
});

module.exports = db;
