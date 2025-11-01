/**
 * Проверка структуры таблицы columns
 */

const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, '..', 'kanban.db');

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('❌ Ошибка подключения:', err);
        process.exit(1);
    }
    
    console.log('✅ Подключение к БД установлено');
    
    db.all('PRAGMA table_info(columns)', (err, rows) => {
        if (err) {
            console.error('❌ Ошибка получения информации:', err);
            db.close();
            process.exit(1);
        }
        
        console.log('\n📊 Структура таблицы columns:');
        if (!rows || rows.length === 0) {
            console.log('⚠️ Таблица columns не найдена!');
        } else {
            rows.forEach(row => {
                console.log(`  - ${row.name}: ${row.type} ${row.notnull ? '(NOT NULL)' : ''} ${row.pk ? '(PRIMARY KEY)' : ''}`);
            });
        }
        
        // Проверяем наличие user_id
        const hasUserId = rows && rows.some(r => r.name === 'user_id');
        console.log(`\n🔍 Поле user_id ${hasUserId ? '✅ найдено' : '❌ отсутствует'}`);
        
        if (!hasUserId) {
            console.log('\n⚠️ ВНИМАНИЕ: Необходимо запустить миграцию!');
            console.log('   Выполните: npm run migrate-columns-user-id');
        }
        
        db.close();
    });
});

