const express = require('express');
const db = require('../database');
const authenticateToken = require('../middleware/auth');
const { validateClientData, validateIdParam } = require('../middleware/validateRequest');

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

// Получить всех клиентов пользователя
router.get('/', authenticateToken, (req, res) => {
    console.log('📋 Получение клиентов для пользователя:', req.user);
    
    const userId = req.user.userId || req.user.id;
    console.log('👤 User ID из токена:', userId, 'req.user:', JSON.stringify(req.user));
    
    // Проверяем, что userId существует
    if (!userId) {
        console.error('❌ userId отсутствует в токене');
        return res.status(400).json({ error: 'Некорректный токен авторизации' });
    }
    
    db.all(
        "SELECT * FROM clients WHERE user_id = ? ORDER BY created_at DESC",
        [userId],
        (err, clients) => {
            if (err) {
                console.error('❌ Ошибка получения клиентов:', err);
                return res.status(500).json({ error: 'Ошибка получения клиентов: ' + err.message });
            }
            
            console.log('✅ Найдено клиентов:', clients ? clients.length : 0);
            res.json(clients || []);
        }
    );
});

// Получить клиента по ID
router.get('/:id', authenticateToken, validateIdParam, (req, res) => {
    const clientId = req.params.id;
    
    console.log('📋 Получение клиента:', clientId);
    
    db.get(
        "SELECT * FROM clients WHERE id = ? AND user_id = ?",
        [clientId, req.user.userId || req.user.id],
        (err, client) => {
            if (err) {
                console.error('❌ Ошибка получения клиента:', err);
                return res.status(500).json({ error: 'Ошибка получения клиента' });
            }
            
            if (!client) {
                return res.status(404).json({ error: 'Клиент не найден' });
            }
            
            res.json(client);
        }
    );
});

// Создать нового клиента
router.post('/', authenticateToken, validateClientData, (req, res) => {
    const { name, email, phone, company } = req.body;

    console.log('➕ Создание нового клиента:', name);
    console.log('📝 Данные клиента:', { name, email, phone, company });

    if (!name || name.trim().length === 0) {
        return res.status(400).json({ error: 'Имя клиента обязательно' });
    }

    const userId = req.user.userId || req.user.id;
    console.log('👤 User ID из токена:', userId, 'req.user:', JSON.stringify(req.user));
    
    // Проверяем, что userId существует
    if (!userId) {
        console.error('❌ userId отсутствует в токене');
        return res.status(400).json({ error: 'Некорректный токен авторизации' });
    }
    
    // Проверяем, что пользователь существует в базе
    db.get("SELECT id FROM users WHERE id = ?", [userId], (err, user) => {
        if (err) {
            console.error('❌ Ошибка проверки пользователя:', err);
            return res.status(500).json({ error: 'Ошибка проверки пользователя' });
        }
        
        if (!user) {
            console.error('❌ Пользователь с ID', userId, 'не найден в базе');
            return res.status(400).json({ error: 'Пользователь не найден. Выполните повторный вход.' });
        }
        
        // Создаем клиента
        db.run(
        "INSERT INTO clients (name, email, phone, company, user_id) VALUES (?, ?, ?, ?, ?)",
        [name.trim(), email?.trim() || '', phone?.trim() || '', company?.trim() || '', userId],
        function(err) {
            if (err) {
                console.error('❌ Ошибка создания клиента:', err);
                console.error('❌ Детали ошибки:', {
                    code: err.code,
                    errno: err.errno,
                    message: err.message,
                    sql: err.sql,
                    params: [name.trim(), email?.trim() || '', phone?.trim() || '', company?.trim() || '', userId]
                });
                return res.status(500).json({ error: 'Ошибка создания клиента: ' + err.message });
            }

            console.log('✅ Клиент создан с ID:', this.lastID);

            // Получаем созданного клиента
            db.get(
                "SELECT * FROM clients WHERE id = ?",
                [this.lastID],
                (err, client) => {
                    if (err) {
                        console.error('❌ Ошибка получения созданного клиента:', err);
                        return res.status(500).json({ error: 'Ошибка получения клиента: ' + err.message });
                    }

                    res.status(201).json(client);
                }
            );
        }
    );
    });
});

// Обновить клиента
router.put('/:id', authenticateToken, validateIdParam, validateClientData, (req, res) => {
    const clientId = req.params.id;
    const { name, email, phone, company } = req.body;

    console.log('✏️ Обновление клиента:', clientId);

    // Валидация уже выполнена в middleware

    db.run(
        "UPDATE clients SET name = ?, email = ?, phone = ?, company = ? WHERE id = ? AND user_id = ?",
        [name.trim(), email?.trim() || '', phone?.trim() || '', company?.trim() || '', clientId, req.user.userId || req.user.id],
        function(err) {
            if (err) {
                console.error('❌ Ошибка обновления клиента:', err);
                return res.status(500).json({ error: 'Ошибка обновления клиента' });
            }

            if (this.changes === 0) {
                return res.status(404).json({ error: 'Клиент не найден' });
            }

            console.log('✅ Клиент обновлен:', clientId);

            // Получаем обновленного клиента
            db.get(
                "SELECT * FROM clients WHERE id = ?",
                [clientId],
                (err, client) => {
                    if (err) {
                        console.error('❌ Ошибка получения обновленного клиента:', err);
                        return res.status(500).json({ error: 'Ошибка получения клиента' });
                    }

                    res.json(client);
                }
            );
        }
    );
});

// Удалить клиента
router.delete('/:id', authenticateToken, validateIdParam, (req, res) => {
    const clientId = req.params.id;

    console.log('🗑️ Удаление клиента:', clientId);

    db.run(
        "DELETE FROM clients WHERE id = ? AND user_id = ?",
        [clientId, req.user.userId || req.user.id],
        function(err) {
            if (err) {
                console.error('❌ Ошибка удаления клиента:', err);
                return res.status(500).json({ error: 'Ошибка удаления клиента' });
            }

            if (this.changes === 0) {
                console.log('❌ Клиент не найден или не принадлежит пользователю:', clientId);
                return res.status(404).json({ error: 'Клиент не найден' });
            }

            console.log('✅ Клиент удален:', clientId);
            res.json({ message: 'Клиент успешно удален' });
        }
    );
});

module.exports = router;

