const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbPath = path.join(__dirname, '..', 'kanban.db');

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
    // Колонки теперь привязаны к пользователю (user_id)
    db.run(`
        CREATE TABLE columns (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            position INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users (id)
        )
    `, (err) => {
        if (err) {
            console.error('❌ Ошибка создания таблицы columns:', err);
        } else {
            console.log('✅ Таблица columns создана (с user_id)');
            
            // Колонки по умолчанию будут создаваться для каждого нового пользователя
            // через отдельную миграцию или при первом входе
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

    // Создаем индексы для улучшения производительности
    console.log('📊 Создание индексов...');
    
    db.run("CREATE INDEX IF NOT EXISTS idx_tickets_user_id ON tickets(user_id)", (err) => {
        if (err) {
            console.error('❌ Ошибка создания индекса idx_tickets_user_id:', err);
        } else {
            console.log('✅ Индекс idx_tickets_user_id создан');
        }
    });

    db.run("CREATE INDEX IF NOT EXISTS idx_tickets_column_id ON tickets(column_id)", (err) => {
        if (err) {
            console.error('❌ Ошибка создания индекса idx_tickets_column_id:', err);
        } else {
            console.log('✅ Индекс idx_tickets_column_id создан');
        }
    });

    db.run("CREATE INDEX IF NOT EXISTS idx_tickets_client_id ON tickets(client_id)", (err) => {
        if (err) {
            console.error('❌ Ошибка создания индекса idx_tickets_client_id:', err);
        } else {
            console.log('✅ Индекс idx_tickets_client_id создан');
        }
    });

    db.run("CREATE INDEX IF NOT EXISTS idx_tickets_user_column ON tickets(user_id, column_id)", (err) => {
        if (err) {
            console.error('❌ Ошибка создания индекса idx_tickets_user_column:', err);
        } else {
            console.log('✅ Индекс idx_tickets_user_column создан');
        }
    });

    db.run("CREATE INDEX IF NOT EXISTS idx_clients_user_id ON clients(user_id)", (err) => {
        if (err) {
            console.error('❌ Ошибка создания индекса idx_clients_user_id:', err);
        } else {
            console.log('✅ Индекс idx_clients_user_id создан');
        }
    });

    db.run("CREATE INDEX IF NOT EXISTS idx_clients_email ON clients(email)", (err) => {
        if (err) {
            console.error('❌ Ошибка создания индекса idx_clients_email:', err);
        } else {
            console.log('✅ Индекс idx_clients_email создан');
        }
    });

    // Создаем таблицу audit_log для истории изменений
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
            console.error('❌ Ошибка создания таблицы audit_log:', err);
        } else {
            console.log('✅ Таблица audit_log создана');
        }
    });

    // Индексы для audit_log
    db.run("CREATE INDEX IF NOT EXISTS idx_audit_log_user_id ON audit_log(user_id)", (err) => {
        if (err) {
            console.error('❌ Ошибка создания индекса idx_audit_log_user_id:', err);
        } else {
            console.log('✅ Индекс idx_audit_log_user_id создан');
        }
    });

    db.run("CREATE INDEX IF NOT EXISTS idx_audit_log_entity ON audit_log(entity_type, entity_id)", (err) => {
        if (err) {
            console.error('❌ Ошибка создания индекса idx_audit_log_entity:', err);
        } else {
            console.log('✅ Индекс idx_audit_log_entity создан');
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
