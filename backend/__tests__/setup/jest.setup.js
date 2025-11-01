/**
 * Глобальная настройка для Jest тестов
 */

// Отключаем логирование в тестах (можно включить для отладки)
process.env.ENABLE_FILE_LOGGING = 'false';

// Устанавливаем тестовое окружение
process.env.NODE_ENV = 'test';

// Устанавливаем тестовый JWT_SECRET если не установлен
if (!process.env.JWT_SECRET) {
    process.env.JWT_SECRET = 'test-secret-key-for-testing-minimum-32-characters-long';
}

