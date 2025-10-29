const express = require('express');
const db = require('../database');
const authenticateToken = require('../middleware/auth');
const { validateTaskData, validateIdParam } = require('../middleware/validateRequest');

const router = express.Router();

// Middleware для CORS
router.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', 'http://localhost:3000');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    res.header('Access-Control-Allow-Credentials', 'true');
    
    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }
    next();
});

// Получить все задачи пользователя
router.get('/', authenticateToken, (req, res) => {
    console.log('📋 Получение задач для пользователя:', req.user.username);
    
    db.all(
        `SELECT t.*, c.name as column_name, cl.name as client_name, cl.email as client_email, cl.company as client_company 
         FROM tickets t 
         JOIN columns c ON t.column_id = c.id 
         LEFT JOIN clients cl ON t.client_id = cl.id
         WHERE t.user_id = ? 
         ORDER BY t.column_id, t.position`,
        [req.user.userId],
        (err, tickets) => {
            if (err) {
                console.error('❌ Ошибка получения задач:', err);
                return res.status(500).json({ error: 'Ошибка получения задач' });
            }
            
            console.log('✅ Найдено задач:', tickets.length);
            res.json(tickets);
        }
    );
});

// Создать новую задачу
router.post('/', authenticateToken, validateTaskData, (req, res) => {
    const { title, description, column_id, client_id, amount } = req.body;

    console.log('➕ Создание новой задачи:', title, 'в колонке:', column_id);

    if (!title || !column_id) {
        return res.status(400).json({ error: 'Название и колонка обязательны' });
    }

    if (title.trim().length === 0) {
        return res.status(400).json({ error: 'Название задачи не может быть пустым' });
    }

    if (title.trim().length > 50) {
        return res.status(400).json({ error: 'Название задачи не может превышать 50 символов' });
    }

    // Получаем максимальную позицию в колонке
    db.get(
        "SELECT MAX(position) as max_position FROM tickets WHERE column_id = ? AND user_id = ?",
        [column_id, req.user.userId],
        (err, row) => {
            if (err) {
                console.error('❌ Ошибка получения позиции:', err);
                return res.status(500).json({ error: 'Ошибка сервера' });
            }

            const position = (row.max_position || 0) + 1;

            db.run(
                "INSERT INTO tickets (title, description, column_id, position, user_id, client_id, amount) VALUES (?, ?, ?, ?, ?, ?, ?)",
                [title.trim(), description?.trim() || '', column_id, position, req.user.userId, client_id || null, amount || 0],
                function(err) {
                    if (err) {
                        console.error('❌ Ошибка создания задачи:', err);
                        return res.status(500).json({ error: 'Ошибка создания задачи' });
                    }

                    console.log('✅ Задача создана с ID:', this.lastID);

                    // Получаем созданную задачу с информацией о колонке
                    db.get(
                        `SELECT t.*, c.name as column_name, cl.name as client_name, cl.email as client_email, cl.company as client_company 
                         FROM tickets t 
                         JOIN columns c ON t.column_id = c.id 
                         LEFT JOIN clients cl ON t.client_id = cl.id
                         WHERE t.id = ?`,
                        [this.lastID],
                        (err, ticket) => {
                            if (err) {
                                console.error('❌ Ошибка получения созданной задачи:', err);
                                return res.status(500).json({ error: 'Ошибка получения задачи' });
                            }

                            res.status(201).json(ticket);
                        }
                    );
                }
            );
        }
    );
});

// Обновить задачу
router.put('/:id', authenticateToken, validateIdParam, validateTaskData, (req, res) => {
    const taskId = parseInt(req.params.id);
    const { title, description, column_id, client_id, amount } = req.body;

    console.log('✏️ Обновление задачи:', taskId);

    if (!title || !column_id) {
        return res.status(400).json({ error: 'Название и колонка обязательны' });
    }

    if (title.trim().length === 0) {
        return res.status(400).json({ error: 'Название задачи не может быть пустым' });
    }

    if (title.trim().length > 50) {
        return res.status(400).json({ error: 'Название задачи не может превышать 50 символов' });
    }

    // Проверяем, принадлежит ли задача пользователю
    db.get(
        "SELECT * FROM tickets WHERE id = ? AND user_id = ?",
        [taskId, req.user.userId],
        (err, ticket) => {
            if (err) {
                console.error('❌ Ошибка поиска задачи:', err);
                return res.status(500).json({ error: 'Ошибка сервера' });
            }

            if (!ticket) {
                console.log('❌ Задача не найдена или не принадлежит пользователю:', taskId);
                return res.status(404).json({ error: 'Задача не найдена' });
            }

            // Если колонка изменилась, нужно пересчитать позицию
            if (ticket.column_id !== column_id) {
                db.get(
                    "SELECT MAX(position) as max_position FROM tickets WHERE column_id = ? AND user_id = ?",
                    [column_id, req.user.userId],
                    (err, row) => {
                        if (err) {
                            console.error('❌ Ошибка получения позиции:', err);
                            return res.status(500).json({ error: 'Ошибка сервера' });
                        }

                        const newPosition = (row.max_position || 0) + 1;
                        updateTicket(newPosition);
                    }
                );
            } else {
                updateTicket(ticket.position);
            }

            function updateTicket(position) {
                db.run(
                    "UPDATE tickets SET title = ?, description = ?, column_id = ?, position = ?, client_id = ?, amount = ? WHERE id = ? AND user_id = ?",
                    [title.trim(), description?.trim() || '', column_id, position, client_id || null, amount || 0, taskId, req.user.userId],
                    function(err) {
                        if (err) {
                            console.error('❌ Ошибка обновления задачи:', err);
                            return res.status(500).json({ error: 'Ошибка обновления задачи' });
                        }

                        if (this.changes === 0) {
                            return res.status(404).json({ error: 'Задача не найдена' });
                        }

                        console.log('✅ Задача обновлена:', taskId);

                        // Получаем обновленную задачу
                        db.get(
                            `SELECT t.*, c.name as column_name, cl.name as client_name, cl.email as client_email, cl.company as client_company 
                             FROM tickets t 
                             JOIN columns c ON t.column_id = c.id 
                             LEFT JOIN clients cl ON t.client_id = cl.id
                             WHERE t.id = ?`,
                            [taskId],
                            (err, updatedTicket) => {
                                if (err) {
                                    console.error('❌ Ошибка получения обновленной задачи:', err);
                                    return res.status(500).json({ error: 'Ошибка получения задачи' });
                                }

                                res.json(updatedTicket);
                            }
                        );
                    }
                );
            }
        }
    );
});

// Переместить задачу
router.patch('/:id/move', authenticateToken, validateIdParam, (req, res) => {
    const taskId = req.params.id;
    const { column_id, position } = req.body;

    console.log('🔄 Запрос на перемещение задачи');
    console.log('📝 Task ID:', taskId);
    console.log('📦 Request body:', req.body);
    console.log('📦 Column ID:', column_id, 'Type:', typeof column_id);
    console.log('📦 Position:', position, 'Type:', typeof position);
    console.log('👤 User ID:', req.user.userId || req.user.id);

    if (!column_id && column_id !== 0) {
        console.error('❌ Отсутствует column_id');
        return res.status(400).json({ error: 'Колонка обязательна' });
    }
    
    if (position === undefined || position === null) {
        console.error('❌ Отсутствует position');
        return res.status(400).json({ error: 'Позиция обязательна' });
    }

    // Проверяем, принадлежит ли задача пользователю
    db.get(
        "SELECT * FROM tickets WHERE id = ? AND user_id = ?",
        [taskId, req.user.userId],
        (err, ticket) => {
            if (err) {
                console.error('❌ Ошибка поиска задачи:', err);
                return res.status(500).json({ error: 'Ошибка сервера' });
            }

            if (!ticket) {
                console.log('❌ Задача не найдена или не принадлежит пользователю:', taskId);
                return res.status(404).json({ error: 'Задача не найдена' });
            }

            // Обновляем позицию задачи
            db.run(
                "UPDATE tickets SET column_id = ?, position = ? WHERE id = ? AND user_id = ?",
                [column_id, position, taskId, req.user.userId],
                function(err) {
                    if (err) {
                        console.error('❌ Ошибка перемещения задачи:', err);
                        return res.status(500).json({ error: 'Ошибка перемещения задачи' });
                    }

                    console.log('✅ Задача перемещена:', taskId);
                    res.json({ message: 'Задача успешно перемещена' });
                }
            );
        }
    );
});

// Удалить задачу
router.delete('/:id', authenticateToken, validateIdParam, (req, res) => {
    const taskId = req.params.id;

    console.log('🗑️ Удаление задачи:', taskId);

    db.run(
        "DELETE FROM tickets WHERE id = ? AND user_id = ?",
        [taskId, req.user.userId],
        function(err) {
            if (err) {
                console.error('❌ Ошибка удаления задачи:', err);
                return res.status(500).json({ error: 'Ошибка удаления задачи' });
            }

            if (this.changes === 0) {
                console.log('❌ Задача не найдена или не принадлежит пользователю:', taskId);
                return res.status(404).json({ error: 'Задача не найдена' });
            }

            console.log('✅ Задача удалена:', taskId);
            res.json({ message: 'Задача успешно удалена' });
        }
    );
});

module.exports = router;