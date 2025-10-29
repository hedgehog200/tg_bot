const express = require('express');
const db = require('../database');
const authenticateToken = require('../middleware/auth');

const router = express.Router();

// Middleware для CORS
router.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', 'http://localhost:3000');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    res.header('Access-Control-Allow-Credentials', 'true');
    
    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }
    next();
});

// Получить все колонки
router.get('/', authenticateToken, (req, res) => {
    console.log('📋 Получение колонок');
    
    db.all(
        "SELECT * FROM columns ORDER BY position",
        [],
        (err, columns) => {
            if (err) {
                console.error('❌ Ошибка получения колонок:', err);
                return res.status(500).json({ error: 'Ошибка получения колонок' });
            }
            
            console.log('✅ Найдено колонок:', columns.length);
            res.json(columns);
        }
    );
});

// Создать новую колонку
router.post('/', authenticateToken, (req, res) => {
    const { name } = req.body;

    console.log('➕ Создание новой колонки:', name);

    if (!name || name.trim().length === 0) {
        return res.status(400).json({ error: 'Название колонки обязательно' });
    }

    // Получаем максимальную позицию
    db.get(
        "SELECT MAX(position) as max_position FROM columns",
        [],
        (err, row) => {
            if (err) {
                console.error('❌ Ошибка получения позиции:', err);
                return res.status(500).json({ error: 'Ошибка сервера' });
            }

            const position = (row.max_position || 0) + 1;

            db.run(
                "INSERT INTO columns (name, position) VALUES (?, ?)",
                [name.trim(), position],
                function(err) {
                    if (err) {
                        console.error('❌ Ошибка создания колонки:', err);
                        return res.status(500).json({ error: 'Ошибка создания колонки' });
                    }

                    console.log('✅ Колонка создана с ID:', this.lastID);

                    // Получаем созданную колонку
                    db.get(
                        "SELECT * FROM columns WHERE id = ?",
                        [this.lastID],
                        (err, column) => {
                            if (err) {
                                console.error('❌ Ошибка получения созданной колонки:', err);
                                return res.status(500).json({ error: 'Ошибка получения колонки' });
                            }

                            res.status(201).json(column);
                        }
                    );
                }
            );
        }
    );
});

// Обновить колонку
router.put('/:id', authenticateToken, (req, res) => {
    const columnId = parseInt(req.params.id);
    const { name } = req.body;

    console.log('✏️ Обновление колонки:', columnId);

    if (!name || name.trim().length === 0) {
        return res.status(400).json({ error: 'Название колонки обязательно' });
    }

    db.run(
        "UPDATE columns SET name = ? WHERE id = ?",
        [name.trim(), columnId],
        function(err) {
            if (err) {
                console.error('❌ Ошибка обновления колонки:', err);
                return res.status(500).json({ error: 'Ошибка обновления колонки' });
            }

            if (this.changes === 0) {
                return res.status(404).json({ error: 'Колонка не найдена' });
            }

            console.log('✅ Колонка обновлена:', columnId);

            // Получаем обновленную колонку
            db.get(
                "SELECT * FROM columns WHERE id = ?",
                [columnId],
                (err, column) => {
                    if (err) {
                        console.error('❌ Ошибка получения обновленной колонки:', err);
                        return res.status(500).json({ error: 'Ошибка получения колонки' });
                    }

                    res.json(column);
                }
            );
        }
    );
});

// Удалить колонку
router.delete('/:id', authenticateToken, (req, res) => {
    const columnId = parseInt(req.params.id);

    console.log('🗑️ Удаление колонки:', columnId);

    // Проверяем, есть ли задачи в этой колонке
    db.get(
        "SELECT COUNT(*) as count FROM tickets WHERE column_id = ?",
        [columnId],
        (err, row) => {
            if (err) {
                console.error('❌ Ошибка проверки задач в колонке:', err);
                return res.status(500).json({ error: 'Ошибка сервера' });
            }

            if (row.count > 0) {
                console.log('❌ Нельзя удалить колонку с задачами:', columnId);
                return res.status(400).json({ 
                    error: `Нельзя удалить колонку, содержащую ${row.count} задач(и)` 
                });
            }

            db.run(
                "DELETE FROM columns WHERE id = ?",
                [columnId],
                function(err) {
                    if (err) {
                        console.error('❌ Ошибка удаления колонки:', err);
                        return res.status(500).json({ error: 'Ошибка удаления колонки' });
                    }

                    if (this.changes === 0) {
                        return res.status(404).json({ error: 'Колонка не найдена' });
                    }

                    console.log('✅ Колонка удалена:', columnId);
                    res.json({ message: 'Колонка успешно удалена' });
                }
            );
        }
    );
});

module.exports = router;