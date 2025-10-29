const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
    console.error('❌ JWT_SECRET не установлен в переменных окружения!');
    process.exit(1);
}

function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    console.log('🔐 Проверка токена:', token ? 'присутствует' : 'отсутствует');

    if (!token) {
        console.log('❌ Токен не предоставлен');
        return res.status(401).json({ error: 'Токен доступа не предоставлен' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            console.log('❌ Недействительный токен:', err.message);
            return res.status(403).json({ error: 'Недействительный токен' });
        }

            console.log('✅ Токен действителен');
        req.user = user;
        next();
    });
}

module.exports = authenticateToken;
