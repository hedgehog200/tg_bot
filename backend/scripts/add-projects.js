/**
 * Миграция: Создание таблицы projects и добавление project_id в tickets
 * Синхронизация клиентов и проектов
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
    // Проверяем, существует ли таблица projects
    db.get("SELECT name FROM sqlite_master WHERE type='table' AND name='projects'", (err, row) => {
        if (err) {
            console.error('❌ Ошибка проверки таблицы projects:', err);
            db.close();
            return;
        }

        if (!row) {
            // Создаем таблицу projects
            db.run(`
                CREATE TABLE projects (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    description TEXT DEFAULT '',
                    client_id INTEGER,
                    user_id INTEGER NOT NULL,
                    status TEXT DEFAULT 'active',
                    start_date DATETIME,
                    end_date DATETIME,
                    budget REAL DEFAULT 0,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (user_id) REFERENCES users (id),
                    FOREIGN KEY (client_id) REFERENCES clients (id)
                )
            `, (err) => {
                if (err) {
                    console.error('❌ Ошибка создания таблицы projects:', err);
                } else {
                    console.log('✅ Таблица projects создана');
                }

                // Создаем индексы для projects
                db.run("CREATE INDEX IF NOT EXISTS idx_projects_user_id ON projects(user_id)", (err) => {
                    if (err) console.error('❌ Ошибка создания индекса idx_projects_user_id:', err);
                    else console.log('✅ Индекс idx_projects_user_id создан');
                });

                db.run("CREATE INDEX IF NOT EXISTS idx_projects_client_id ON projects(client_id)", (err) => {
                    if (err) console.error('❌ Ошибка создания индекса idx_projects_client_id:', err);
                    else console.log('✅ Индекс idx_projects_client_id создан');
                });
            });
        } else {
            console.log('✅ Таблица projects уже существует');
        }

        // Проверяем, есть ли поле project_id в tickets
        db.all("PRAGMA table_info(tickets)", (err, rows) => {
            if (err) {
                console.error('❌ Ошибка проверки структуры tickets:', err);
                db.close();
                return;
            }

            const hasProjectId = rows.some(row => row.name === 'project_id');

            if (!hasProjectId) {
                console.log('📊 Добавление поля project_id в таблицу tickets...');
                db.run('ALTER TABLE tickets ADD COLUMN project_id INTEGER', (err) => {
                    if (err) {
                        console.error('❌ Ошибка добавления поля project_id:', err);
                    } else {
                        console.log('✅ Поле project_id добавлено в tickets');
                        
                        // Создаем индекс для project_id
                        db.run("CREATE INDEX IF NOT EXISTS idx_tickets_project_id ON tickets(project_id)", (err) => {
                            if (err) {
                                console.error('❌ Ошибка создания индекса idx_tickets_project_id:', err);
                            } else {
                                console.log('✅ Индекс idx_tickets_project_id создан');
                            }
                        });
                    }
                    
                    db.close((err) => {
                        if (err) {
                            console.error('❌ Ошибка закрытия БД:', err);
                        } else {
                            console.log('✅ Миграция завершена');
                        }
                    });
                });
            } else {
                console.log('✅ Поле project_id уже существует в tickets');
                db.close((err) => {
                    if (err) {
                        console.error('❌ Ошибка закрытия БД:', err);
                    } else {
                        console.log('✅ Миграция завершена');
                    }
                });
            }
        });
    });
});

