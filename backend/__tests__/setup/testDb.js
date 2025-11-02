/**
 * Утилиты для настройки тестовой базы данных
 */

const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

const TEST_DB_PATH = path.join(__dirname, '../../test.db');

/**
 * Создать тестовую базу данных
 */
function createTestDatabase() {
    return new Promise((resolve, reject) => {
        // Удаляем старую тестовую БД если существует
        if (fs.existsSync(TEST_DB_PATH)) {
            fs.unlinkSync(TEST_DB_PATH);
        }

        const db = new sqlite3.Database(TEST_DB_PATH, (err) => {
            if (err) {
                return reject(err);
            }

            // Включаем внешние ключи
            db.run("PRAGMA foreign_keys = ON", (err) => {
                if (err) {
                    return reject(err);
                }

                // Создаем таблицы
                db.serialize(() => {
                    db.run(`
                        CREATE TABLE users (
                            id INTEGER PRIMARY KEY AUTOINCREMENT,
                            username TEXT UNIQUE NOT NULL,
                            password TEXT NOT NULL,
                            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                        )
                    `);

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
                    `);

                    db.run(`
                        CREATE TABLE columns (
                            id INTEGER PRIMARY KEY AUTOINCREMENT,
                            name TEXT NOT NULL,
                            position INTEGER NOT NULL,
                            user_id INTEGER NOT NULL,
                            FOREIGN KEY (user_id) REFERENCES users (id)
                        )
                    `);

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
                    `);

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
                    `);

                    // Создаем индексы
                    db.run("CREATE INDEX IF NOT EXISTS idx_tickets_user_id ON tickets(user_id)");
                    db.run("CREATE INDEX IF NOT EXISTS idx_tickets_column_id ON tickets(column_id)");
                    db.run("CREATE INDEX IF NOT EXISTS idx_clients_user_id ON clients(user_id)");

                    resolve(db);
                });
            });
        });
    });
}

/**
 * Очистить тестовую базу данных
 */
function clearTestDatabase(db) {
    return new Promise((resolve, reject) => {
        db.serialize(() => {
            db.run("DELETE FROM audit_log");
            db.run("DELETE FROM tickets");
            db.run("DELETE FROM clients");
            db.run("DELETE FROM columns");
            db.run("DELETE FROM users");
            resolve();
        });
    });
}

/**
 * Закрыть тестовую базу данных
 */
function closeTestDatabase(db) {
    return new Promise((resolve, reject) => {
        db.close((err) => {
            if (err) {
                return reject(err);
            }
            // Удаляем файл БД после закрытия
            if (fs.existsSync(TEST_DB_PATH)) {
                fs.unlinkSync(TEST_DB_PATH);
            }
            resolve();
        });
    });
}

module.exports = {
    createTestDatabase,
    clearTestDatabase,
    closeTestDatabase,
    TEST_DB_PATH
};

