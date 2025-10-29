const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbPath = path.join(__dirname, 'kanban.db');

// Удаляем старую базу данных если она существует
if (fs.existsSync(dbPath)) {
    fs.unlinkSync(dbPath);
    console.log('🗑️ Старая база данных удалена');
}

const db = new sqlite3.Database(dbPath);

console.log('🔄 Создаем новую базу данных...');

db.serialize(() => {
    // Создаем таблицу пользователей
    db.run(`
        CREATE TABLE users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `, (err) => {
        if (err) {
            console.error('❌ Ошибка создания таблицы users:', err);
        } else {
            console.log('✅ Таблица users создана');
        }
    });

    // Создаем таблицу клиентов (для CRM)
    db.run(`
        CREATE TABLE clients (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT DEFAULT '',
            phone TEXT DEFAULT '',
            company TEXT DEFAULT '',
            user_id INTEGER NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id)
        )
    `, (err) => {
        if (err) {
            console.error('❌ Ошибка создания таблицы clients:', err);
        } else {
            console.log('✅ Таблица clients создана');
        }
    });

    // Создаем таблицу колонок (воронка продаж)
    db.run(`
        CREATE TABLE columns (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            position INTEGER NOT NULL
        )
    `, (err) => {
        if (err) {
            console.error('❌ Ошибка создания таблицы columns:', err);
        } else {
            console.log('✅ Таблица columns создана');
            
            // Добавляем воронку продаж по умолчанию
            const defaultColumns = [
                { name: 'Лиды', position: 1 },
                { name: 'Квалификация', position: 2 },
                { name: 'Предложение', position: 3 },
                { name: 'Переговоры', position: 4 },
                { name: 'Согласование', position: 5 },
                { name: 'Закрыто', position: 6 },
                { name: 'Отложено', position: 7 },
                { name: 'Новые проекты', position: 8 },
                { name: 'В разработке', position: 9 },
                { name: 'Тестирование', position: 10 }
            ];

            defaultColumns.forEach((column, index) => {
                db.run(
                    "INSERT INTO columns (name, position) VALUES (?, ?)",
                    [column.name, column.position],
                    function(err) {
                        if (err) {
                            console.error('❌ Ошибка создания колонки:', column.name, err);
                        } else {
                            console.log('✅ Создана колонка:', column.name, 'ID:', this.lastID);
                        }
                    }
                );
            });
        }
    });

    // Создаем таблицу задач/сделок
    db.run(`
        CREATE TABLE tickets (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            description TEXT DEFAULT '',
            column_id INTEGER NOT NULL,
            position INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            client_id INTEGER,
            amount REAL DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (column_id) REFERENCES columns (id),
            FOREIGN KEY (user_id) REFERENCES users (id),
            FOREIGN KEY (client_id) REFERENCES clients (id)
        )
    `, (err) => {
        if (err) {
            console.error('❌ Ошибка создания таблицы tickets:', err);
        } else {
            console.log('✅ Таблица tickets создана');
        }
    });
});

// Закрываем соединение через 2 секунды
setTimeout(() => {
    db.close((err) => {
        if (err) {
            console.error('❌ Ошибка закрытия базы данных:', err);
        } else {
            console.log('✅ База данных создана и готова к использованию');
            console.log('🚀 Теперь можно запускать сервер: npm start');
        }
        process.exit(0);
    });
}, 2000);
