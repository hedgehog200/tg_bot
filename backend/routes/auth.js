const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const db = require('../config/database');
const { validateRegistrationData } = require('../middleware/validateRequest');
const corsMiddleware = require('../middleware/cors');
const { logger } = require('../utils/logger');
const { handleDatabaseError } = require('../utils/errorHandler');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
    logger.error('JWT_SECRET не установлен в переменных окружения!');
    process.exit(1);
}

// Rate limiting для защиты от брутфорса
const authLimiter = rateLimit({
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 минут
    max: parseInt(process.env.RATE_LIMIT_MAX_ATTEMPTS) || 5, // максимум 5 попыток
    message: { error: 'Слишком много попыток. Попробуйте позже через 15 минут.' },
    standardHeaders: true,
    legacyHeaders: false,
});

// Middleware для CORS (централизованный)
router.use(corsMiddleware);

// Эндпоинт для проверки доступности API
router.get('/test', (req, res) => {
    res.json({ message: 'API server is running', timestamp: new Date().toISOString() });
});

// Регистрация (с rate limiting)
router.post('/register', authLimiter, validateRegistrationData, async (req, res) => {
    const { username, password } = req.body;

    logger.info('Попытка регистрации', { username });

    if (!username || !password) {
        return res.status(400).json({ error: 'Логин и пароль обязательны' });
    }

    // Валидация уже выполнена в middleware

    try {
        // Проверяем, существует ли пользователь
        db.get("SELECT id FROM users WHERE username = ?", [username], async (err, row) => {
            if (err) {
                return handleDatabaseError(err, res, process.env.NODE_ENV === 'production');
            }

            if (row) {
                logger.warn('Пользователь уже существует', { username });
                return res.status(400).json({ error: 'Пользователь с таким логином уже существует' });
            }

            // Хешируем пароль
            const saltRounds = 10;
            const hashedPassword = await bcrypt.hash(password, saltRounds);

            // Создаем пользователя
            db.run(
                "INSERT INTO users (username, password) VALUES (?, ?)",
                [username, hashedPassword],
                function(err) {
                    if (err) {
                        return handleDatabaseError(err, res, process.env.NODE_ENV === 'production');
                    }

                    const userId = this.lastID;
                    logger.success('Пользователь создан', { userId, username });

                    // Создаем JWT токен
                    const token = jwt.sign(
                        { userId, username },
                        JWT_SECRET,
                        { expiresIn: '7d' }
                    );

                    res.status(201).json({
                        message: 'Пользователь успешно зарегистрирован',
                        token,
                        user: { id: userId, username }
                    });
                }
            );
        });
    } catch (error) {
        logger.error('Ошибка при регистрации', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// Вход (с rate limiting)
router.post('/login', authLimiter, (req, res) => {
    const { username, password } = req.body;

    logger.info('Попытка входа', { username });

    if (!username || !password) {
        return res.status(400).json({ error: 'Логин и пароль обязательны' });
    }

    // Находим пользователя
    db.get("SELECT * FROM users WHERE username = ?", [username], async (err, user) => {
        if (err) {
            return handleDatabaseError(err, res, process.env.NODE_ENV === 'production');
        }

        if (!user) {
            logger.warn('Пользователь не найден при входе', { username });
            return res.status(401).json({ error: 'Неверный логин или пароль' });
        }

        try {
            // Проверяем пароль
            const isValidPassword = await bcrypt.compare(password, user.password);

            if (!isValidPassword) {
                logger.warn('Неверный пароль', { username });
                return res.status(401).json({ error: 'Неверный логин или пароль' });
            }

            logger.success('Успешный вход', { userId: user.id, username });

            // Создаем JWT токен
            const token = jwt.sign(
                { userId: user.id, username: user.username },
                JWT_SECRET,
                { expiresIn: '7d' }
            );

            res.json({
                message: 'Успешный вход',
                token,
                user: { id: user.id, username: user.username }
            });
        } catch (error) {
            logger.error('Ошибка при проверке пароля', error);
            res.status(500).json({ error: 'Ошибка сервера' });
        }
    });
});

// Проверка токена
router.get('/verify', require('../middleware/auth'), (req, res) => {
    res.json({
        message: 'Токен действителен',
        user: { id: req.user.userId, username: req.user.username }
    });
});

module.exports = router;