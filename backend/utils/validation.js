const validator = require('validator');

/**
 * Валидация входных данных для безопасности
 */

// Санитизация HTML/JS
// НЕ экранируем для хранения в БД - экранирование делаем только при выводе в HTML
// Валидация и очистка без экранирования HTML-сущностей
function sanitizeInput(input) {
    if (!input) return '';
    // Только обрезка пробелов и базовая очистка
    // Экранирование HTML делается только при выводе на фронтенде
    return input.trim().replace(/[<>]/g, ''); // Убираем только опасные символы < >
}

// Валидация email
function validateEmail(email) {
    if (!email || !email.trim()) return true; // email не обязателен
    // Нормализуем email перед валидацией
    const normalizedEmail = email.trim().toLowerCase();
    return validator.isEmail(normalizedEmail) && validator.isLength(normalizedEmail, { max: 100 });
}

// Валидация длины
function validateLength(input, min = 0, max = 1000) {
    if (!input) return true;
    return input.length >= min && input.length <= max;
}

// Валидация задачи
function validateTask(title, description = '', column_id, client_id = null, amount = 0) {
    const errors = [];

    if (!title || !title.trim()) {
        errors.push('Название задачи обязательно');
    } else if (title.trim().length > 50) {
        errors.push('Название не может превышать 50 символов');
    }

    if (description && description.length > 1000) {
        errors.push('Описание не может превышать 1000 символов');
    }

    if (!column_id || isNaN(column_id)) {
        errors.push('Колонка обязательна и должна быть числом');
    }

    if (client_id && isNaN(client_id)) {
        errors.push('ID клиента должен быть числом');
    }

    if (amount && (isNaN(amount) || amount < 0)) {
        errors.push('Сумма должна быть положительным числом');
    }

    return errors;
}

// Валидация клиента
function validateClient(name, email = '', phone = '', company = '') {
    const errors = [];

    if (!name || !name.trim()) {
        errors.push('Имя клиента обязательно');
    } else if (name.trim().length > 100) {
        errors.push('Имя не может превышать 100 символов');
    }

    if (email && !validateEmail(email)) {
        errors.push('Некорректный email');
    }

    if (email && email.length > 100) {
        errors.push('Email не может превышать 100 символов');
    }

    if (phone && phone.length > 20) {
        errors.push('Телефон не может превышать 20 символов');
    }

    if (company && company.length > 100) {
        errors.push('Название компании не может превышать 100 символов');
    }

    return errors;
}

// Валидация регистрации
function validateRegistration(username, password) {
    const errors = [];

    if (!username || username.trim().length < 3) {
        errors.push('Логин должен содержать минимум 3 символа');
    }

    if (username && username.length > 50) {
        errors.push('Логин не может превышать 50 символов');
    }

    if (!password || password.length < 6) {
        errors.push('Пароль должен содержать минимум 6 символов');
    }

    if (password && password.length > 100) {
        errors.push('Пароль не может превышать 100 символов');
    }

    return errors;
}

// Валидация столбца
function validateColumn(name) {
    const errors = [];

    if (!name || !name.trim()) {
        errors.push('Название колонки обязательно');
    } else if (name.trim().length > 50) {
        errors.push('Название колонки не может превышать 50 символов');
    }

    return errors;
}

module.exports = {
    sanitizeInput,
    validateEmail,
    validateLength,
    validateTask,
    validateClient,
    validateRegistration,
    validateColumn
};

