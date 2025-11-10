/**
 * Централизованный CORS middleware
 * Используется во всех роутах для обработки CORS запросов
 */

module.exports = (req, res, next) => {
    const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || [
        'http://localhost:3000',
        'http://127.0.0.1:3000',
        'http://localhost:5500'
    ];
    
    const origin = req.headers.origin;
    
    // Проверяем, разрешен ли origin
    if (origin && allowedOrigins.includes(origin)) {
        res.header('Access-Control-Allow-Origin', origin);
    } else if (!origin) {
        // Для запросов без origin (например, Postman) разрешаем любой
        res.header('Access-Control-Allow-Origin', '*');
    }
    
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    res.header('Access-Control-Allow-Credentials', 'true');
    
    // Обрабатываем preflight запросы
    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }
    
    next();
};

