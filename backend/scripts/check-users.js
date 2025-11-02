/**
 * Проверка пользователей в БД
 */

const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, '..', 'kanban.db');

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('❌ Ошибка подключения:', err);
        process.exit(1);
    }
    
    console.log('✅ Подключение к БД установлено\n');
    
    // Проверяем пользователя с ID=1
    db.get('SELECT id, username FROM users WHERE id = ?', [1], (err, user) => {
        if (err) {
            console.error('❌ Ошибка:', err);
        } else {
            console.log('👤 Пользователь с ID=1:', user || 'НЕ НАЙДЕН');
        }
        
        // Показываем всех пользователей
        db.all('SELECT id, username FROM users', (err, users) => {
            if (err) {
                console.error('❌ Ошибка:', err);
            } else {
                console.log('\n📋 Все пользователи в БД:');
                if (users && users.length > 0) {
                    users.forEach(u => console.log(`  ID: ${u.id}, Username: ${u.username}`));
                } else {
                    console.log('  Пользователи не найдены');
                }
            }
            
            db.close();
        });
    });
});

