require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const path = require('path');
const { logger } = require('./utils/logger');

const app = express();
const PORT = process.env.PORT || 3000;

// Инициализация

if (process.env.NODE_ENV !== 'test' && (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'your-super-secret-key-change-this-in-production-min-32-chars')) {
    logger.error('КРИТИЧНО: JWT_SECRET не установлен! Установите уникальный секрет в .env файле');
    logger.error('Создайте файл backend/.env и добавьте: JWT_SECRET=ваш-уникальный-секрет-минимум-32-символа');
    process.exit(1);
}

// Middleware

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
            scriptSrcAttr: ["'none'"],
            styleSrc: [
                "'self'",
                "'unsafe-inline'",
                "https://fonts.googleapis.com",
                "https://cdnjs.cloudflare.com",
                "https://cdn.jsdelivr.net"
            ],
            fontSrc: [
                "'self'",
                "data:",
                "https://fonts.gstatic.com",
                "https://cdnjs.cloudflare.com"
            ],
            imgSrc: ["'self'", "data:", "https:"],
            connectSrc: ["'self'"],
        }
    }
}));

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

app.use(compression({
    filter: (req, res) => {
        if (req.headers['x-no-compression']) {
            return false;
        }
        return compression.filter(req, res);
    },
    level: process.env.NODE_ENV === 'production' ? 6 : 1
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting

const { apiLimiter } = require('./middleware/rateLimiter');
const { logRateLimitExceeded } = require('./utils/securityLogger');

const rateLimitLogger = (req, res, next) => {
    apiLimiter(req, res, (err) => {
        if (err && err.status === 429) {
            logRateLimitExceeded(req);
        }
        if (err) return next(err);
        next();
    });
};

app.use('/api', rateLimitLogger);

// Логирование

const { logRequest } = require('./utils/logger');
app.use((req, res, next) => {
    const logInfo = logRequest(req);
    logger.debug('HTTP запрос', logInfo);
    next();
});

// Подключение к БД

const db = require('./config/database');

// Аутентификация

const authenticateToken = require('./middleware/auth');

// Маршруты

const authRoutes = require('./routes/auth');
const ticketsRoutes = require('./routes/tickets');
const columnsRoutes = require('./routes/columns');
const clientsRoutes = require('./routes/clients');
const projectsRoutes = require('./routes/projects');
const auditRoutes = require('./routes/audit');
const dashboardRoutes = require('./routes/dashboard');
const logsRoutes = require('./routes/logs');

app.use('/api/auth', authRoutes);
app.use('/api/tickets', authenticateToken, ticketsRoutes);
app.use('/api/columns', authenticateToken, columnsRoutes);
app.use('/api/clients', authenticateToken, clientsRoutes);
app.use('/api/projects', authenticateToken, projectsRoutes);
app.use('/api/audit', authenticateToken, auditRoutes);
app.use('/api/dashboard', authenticateToken, dashboardRoutes);
app.use('/api/logs', logsRoutes);

// Health check

app.get('/api/health', (req, res) => {
    db.get('SELECT 1', (err) => {
        if (err) {
            return res.status(503).json({ 
                status: 'error',
                message: 'Database connection failed',
                timestamp: new Date().toISOString()
            });
        }
        
        res.json({ 
            status: 'ok',
            message: 'Server is healthy',
            timestamp: new Date().toISOString(),
            uptime: process.uptime(),
            environment: process.env.NODE_ENV || 'development'
        });
    });
});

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
            'POST /api/clients',
            'GET /api/health'
        ]
    });
});

// Статические файлы

app.use(express.static(path.join(__dirname, '../frontend')));

// SPA маршруты

app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// Обработка ошибок

const { errorHandler } = require('./utils/errorHandler');
app.use(errorHandler);

// Запуск сервера

if (process.env.NODE_ENV !== 'test') {
    app.listen(PORT, () => {
        logger.success('Сервер запущен', {
            port: PORT,
            url: `http://localhost:${PORT}`,
            staticFiles: path.join(__dirname, '../frontend'),
            environment: process.env.NODE_ENV || 'development'
        });
        
        logger.info('Доступные маршруты', {
            routes: [
                'POST /api/auth/register - Регистрация',
                'POST /api/auth/login - Вход',
                'GET /api/auth/verify - Проверка токена',
                'GET /api/test - Тест API',
                'GET /api/health - Health check'
            ]
        });
    });
}

module.exports = app;

