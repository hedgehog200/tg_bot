// Загрузка переменных окружения
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Проверка обязательных переменных окружения
if (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'your-super-secret-key-change-this-in-production-min-32-chars') {
    console.error('❌ КРИТИЧНО: JWT_SECRET не установлен! Установите уникальный секрет в .env файле');
    console.error('Создайте файл backend/.env и добавьте: JWT_SECRET=ваш-уникальный-секрет-минимум-32-символа');
    process.exit(1);
}

// Security Middleware
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: [
                "'self'",
                "'unsafe-inline'",
                "'unsafe-eval'",
                "https://code.jquery.com",
                "https://cdn.jsdelivr.net"
            ],
            styleSrc: [
                "'self'",
                "'unsafe-inline'",
                "https://fonts.googleapis.com",
                "https://cdnjs.cloudflare.com",
                "https://cdn.jsdelivr.net"
            ],
            fontSrc: [
                "'self'",
                "https://fonts.gstatic.com",
                "https://cdnjs.cloudflare.com"
            ],
            imgSrc: ["'self'", "data:", "https:"],
            connectSrc: ["'self'"],
        }
    }
}));

// CORS с переменными окружения
const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:5500'
];

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Логирование запросов (без чувствительных данных)
app.use((req, res, next) => {
    const logInfo = {
        timestamp: new Date().toISOString(),
        method: req.method,
        path: req.path,
        ip: req.ip
    };
    console.log(JSON.stringify(logInfo));
    next();
});

// Подключение к базе данных
const db = require('./database');

// Middleware аутентификации
const authenticateToken = require('./middleware/auth');

// Маршруты API
const authRoutes = require('./routes/auth');
const ticketsRoutes = require('./routes/tickets');
const columnsRoutes = require('./routes/columns');
const clientsRoutes = require('./routes/clients');

app.use('/api/auth', authRoutes);
app.use('/api/tickets', authenticateToken, ticketsRoutes);
app.use('/api/columns', authenticateToken, columnsRoutes);
app.use('/api/clients', authenticateToken, clientsRoutes);

// Тестовый маршрут
app.get('/api/test', (req, res) => {
    res.json({ 
        message: 'API работает!', 
        timestamp: new Date().toISOString(),
        routes: [
            'POST /api/auth/register',
            'POST /api/auth/login',
            'GET /api/auth/verify',
            'GET /api/tickets',
            'POST /api/tickets',
            'GET /api/columns',
            'GET /api/clients',
            'POST /api/clients'
        ]
    });
});

// Статические файлы
app.use(express.static(path.join(__dirname, '../frontend')));

// Обработка всех остальных маршрутов (SPA)
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// Обработка ошибок
const { errorHandler } = require('./utils/errorHandler');
app.use(errorHandler);

// Запуск сервера
app.listen(PORT, () => {
    console.log(`🚀 Сервер запущен на http://localhost:${PORT}`);
    console.log(`📁 Статические файлы: ${path.join(__dirname, '../frontend')}`);
    console.log('🔗 Доступные маршруты:');
    console.log('   POST /api/auth/register - Регистрация');
    console.log('   POST /api/auth/login - Вход');
    console.log('   GET /api/auth/verify - Проверка токена');
    console.log('   GET /api/test - Тест API');
});

module.exports = app;

