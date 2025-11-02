const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbPath = path.join(__dirname, '..', 'kanban.db');

console.log('🔄 Запуск миграции базы данных...');

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('❌ Ошибка подключения к базе данных:', err);
        process.exit(1);
    } else {
        console.log('✅ Подключение к базе данных установлено');
    }
});

// Выполняем миграцию
db.serialize(() => {
    // Проверяем, существует ли таблица clients
    db.get("SELECT name FROM sqlite_master WHERE type='table' AND name='clients'", (err, row) => {
        if (err) {
            console.error('❌ Ошибка проверки таблицы clients:', err);
            process.exit(1);
        }

        if (!row) {
            console.log('📊 Создание таблицы clients...');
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
        } else {
            console.log('✅ Таблица clients уже существует');
        }
    });

    // Проверяем и добавляем поля в таблицу tickets
    db.all("PRAGMA table_info(tickets)", (err, rows) => {
        if (err) {
            console.error('❌ Ошибка получения информации о таблице tickets:', err);
            process.exit(1);
        }

        if (!rows || !Array.isArray(rows)) {
            console.log('⚠️ Таблица tickets не найдена или пуста');
            return;
        }

        const columns = rows.map(row => row.name);
        const hasClientId = columns.includes('client_id');
        const hasAmount = columns.includes('amount');

        if (!hasClientId) {
            console.log('📊 Добавление поля client_id в таблицу tickets...');
            db.run('ALTER TABLE tickets ADD COLUMN client_id INTEGER', (err) => {
                if (err) {
                    console.error('❌ Ошибка добавления поля client_id:', err);
                } else {
                    console.log('✅ Поле client_id добавлено');
                }

                // Добавляем внешний ключ
                db.run(`
                    CREATE TABLE tickets_new (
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
                        console.log('⚠️ Продолжаем миграцию без внешних ключей');
                    }
                });
            });
        } else {
            console.log('✅ Поле client_id уже существует');
        }

        if (!hasAmount) {
            console.log('📊 Добавление поля amount в таблицу tickets...');
            db.run('ALTER TABLE tickets ADD COLUMN amount REAL DEFAULT 0', (err) => {
                if (err) {
                    console.error('❌ Ошибка добавления поля amount:', err);
                } else {
                    console.log('✅ Поле amount добавлено');
                }
            });
        } else {
            console.log('✅ Поле amount уже существует');
        }
    });

    // Проверяем колонки по умолчанию
    db.get("SELECT COUNT(*) as count FROM columns", (err, row) => {
        if (err) {
            console.error('❌ Ошибка проверки колонок:', err);
        } else         if (row.count === 0) {
            console.log('📊 Добавление колонок по умолчанию...');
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

            defaultColumns.forEach(column => {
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
        } else {
            console.log('✅ Колонки уже существуют, количество:', row.count);
            // Проверяем, нужно ли добавить недостающие колонки
            const requiredColumns = [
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
            
            requiredColumns.forEach(column => {
                db.get("SELECT id FROM columns WHERE name = ?", [column.name], (err, row) => {
                    if (!row) {
                        console.log('📊 Добавление новой колонки:', column.name);
                        db.run(
                            "INSERT INTO columns (name, position) VALUES (?, ?)",
                            [column.name, column.position],
                            function(insertErr) {
                                if (insertErr) {
                                    console.error('❌ Ошибка добавления колонки:', column.name, insertErr);
                                } else {
                                    console.log('✅ Добавлена колонка:', column.name, 'ID:', this.lastID);
                                }
                            }
                        );
                    }
                });
            });
        }
    });

    // Закрываем соединение через 3 секунды
    setTimeout(() => {
        db.close((err) => {
            if (err) {
                console.error('❌ Ошибка закрытия базы данных:', err);
            } else {
                console.log('✅ Миграция завершена');
            }
            process.exit(0);
        });
    }, 3000);
});

