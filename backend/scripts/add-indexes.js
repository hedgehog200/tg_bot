/**
 * Скрипт для добавления индексов в базу данных
 * Улучшает производительность запросов
 * 
 * Запуск: node add-indexes.js
 */

const db = require('../config/database');

console.log('🔍 Добавление индексов для улучшения производительности...');

db.serialize(() => {
    // Индексы для таблицы tickets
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

    // Композитный индекс для частого запроса (user_id + column_id)
    db.run("CREATE INDEX IF NOT EXISTS idx_tickets_user_column ON tickets(user_id, column_id)", (err) => {
        if (err) {
            console.error('❌ Ошибка создания индекса idx_tickets_user_column:', err);
        } else {
            console.log('✅ Индекс idx_tickets_user_column создан');
        }
    });

    // Индексы для таблицы clients
    db.run("CREATE INDEX IF NOT EXISTS idx_clients_user_id ON clients(user_id)", (err) => {
        if (err) {
            console.error('❌ Ошибка создания индекса idx_clients_user_id:', err);
        } else {
            console.log('✅ Индекс idx_clients_user_id создан');
        }
    });

    // Индекс для поиска по email (если нужен)
    db.run("CREATE INDEX IF NOT EXISTS idx_clients_email ON clients(email)", (err) => {
        if (err) {
            console.error('❌ Ошибка создания индекса idx_clients_email:', err);
        } else {
            console.log('✅ Индекс idx_clients_email создан');
        }
    });

    // Индекс для таблицы users (username уже уникальный, но для быстрого поиска)
    // PRIMARY KEY уже имеет индекс, но можно добавить для username отдельно если нужно
    db.run("CREATE INDEX IF NOT EXISTS idx_users_username ON users(username)", (err) => {
        if (err) {
            console.error('❌ Ошибка создания индекса idx_users_username:', err);
        } else {
            console.log('✅ Индекс idx_users_username создан (уже есть UNIQUE, но для совместимости)');
        }
    });
});

// Закрываем соединение через 3 секунды
setTimeout(() => {
    db.close((err) => {
        if (err) {
            console.error('❌ Ошибка закрытия базы данных:', err);
        } else {
            console.log('✅ Индексы успешно добавлены');
            console.log('🚀 Производительность базы данных улучшена');
        }
        process.exit(0);
    });
}, 3000);

