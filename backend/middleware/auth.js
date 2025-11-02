const jwt = require('jsonwebtoken');
const { logger } = require('../utils/logger');

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
    logger.error('JWT_SECRET не установлен в переменных окружения!');
    process.exit(1);
}

function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    logger.debug('Проверка токена', { hasToken: !!token, path: req.path });

    if (!token) {
        logger.warn('Токен не предоставлен', { path: req.path });
        return res.status(401).json({ error: 'Токен доступа не предоставлен' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            logger.warn('Недействительный токен', { error: err.message, path: req.path });
            return res.status(403).json({ error: 'Недействительный токен' });
        }

        logger.debug('Токен действителен', { userId: user.userId || user.id, path: req.path });
        req.user = user;
        next();
    });
}

module.exports = authenticateToken;
