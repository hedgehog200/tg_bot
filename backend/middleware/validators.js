/**
 * Express-validator валидации для всех endpoints
 * Заменяет кастомную валидацию на стандартизированную
 */

const { body, param, query, validationResult } = require('express-validator');
const validator = require('validator');

/**
 * Middleware для обработки ошибок валидации
 */
const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            error: 'Ошибка валидации',
            errors: errors.array()
        });
    }
    next();
};

/**
 * Валидация для регистрации
 */
const validateRegistration = [
    body('username')
        .trim()
        .isLength({ min: 3, max: 50 })
        .withMessage('Имя пользователя должно быть от 3 до 50 символов')
        .matches(/^[a-zA-Z0-9_]+$/)
        .withMessage('Имя пользователя может содержать только буквы, цифры и _'),
    body('password')
        .isLength({ min: 6 })
        .withMessage('Пароль должен быть минимум 6 символов')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
        .optional()
        .withMessage('Пароль должен содержать хотя бы одну заглавную букву, одну строчную и одну цифру'),
    handleValidationErrors
];

/**
 * Валидация для входа
 */
const validateLogin = [
    body('username')
        .trim()
        .notEmpty()
        .withMessage('Имя пользователя обязательно'),
    body('password')
        .notEmpty()
        .withMessage('Пароль обязателен'),
    handleValidationErrors
];

/**
 * Валидация для создания/обновления задачи
 */
const validateTask = [
    body('title')
        .trim()
        .notEmpty()
        .withMessage('Название задачи обязательно')
        .isLength({ min: 1, max: 50 })
        .withMessage('Название задачи должно быть от 1 до 50 символов'),
    body('description')
        .optional({ nullable: true, checkFalsy: true })
        .trim()
        .isLength({ max: 1000 })
        .withMessage('Описание не может превышать 1000 символов'),
    body('column_id')
        .notEmpty()
        .withMessage('ID колонки обязателен')
        .isInt({ min: 1 })
        .withMessage('ID колонки должен быть положительным числом')
        .toInt(),
    body('client_id')
        .optional({ nullable: true, checkFalsy: true })
        .custom((value) => {
            if (value === null || value === undefined || value === '') {
                return true; // Разрешаем null/undefined/пустую строку
            }
            const num = parseInt(value);
            if (isNaN(num) || num < 1) {
                throw new Error('ID клиента должен быть положительным числом');
            }
            return true;
        })
        .toInt(),
    body('amount')
        .optional({ nullable: true })
        .custom((value) => {
            if (value === null || value === undefined || value === '') {
                return true; // Разрешаем null/undefined/пустую строку
            }
            const num = parseFloat(value);
            if (isNaN(num) || num < 0) {
                throw new Error('Сумма должна быть неотрицательным числом');
            }
            return true;
        }),
    body('project_id')
        .optional({ nullable: true, checkFalsy: true })
        .custom((value) => {
            if (value === null || value === undefined || value === '') {
                return true; // Разрешаем null/undefined/пустую строку
            }
            const num = parseInt(value);
            if (isNaN(num) || num < 1) {
                throw new Error('ID проекта должен быть положительным числом');
            }
            return true;
        })
        .toInt(),
    body('event_date')
        .optional()
        .custom((value) => {
            // Если поле отсутствует или пустое, пропускаем валидацию
            if (value === undefined || value === null || value === '') {
                return true;
            }
            // Проверяем ISO 8601 формат
            return require('validator').isISO8601(value);
        })
        .withMessage('Дата события должна быть в формате ISO 8601'),
    body('event_end_date')
        .optional()
        .custom((value) => {
            // Если поле отсутствует или пустое, пропускаем валидацию
            if (value === undefined || value === null || value === '') {
                return true;
            }
            // Проверяем ISO 8601 формат
            return require('validator').isISO8601(value);
        })
        .withMessage('Дата окончания события должна быть в формате ISO 8601'),
    handleValidationErrors
];

/**
 * Валидация для создания/обновления клиента
 */
const validateClient = [
    body('name')
        .trim()
        .notEmpty()
        .withMessage('Имя клиента обязательно')
        .isLength({ min: 1, max: 100 })
        .withMessage('Имя клиента должно быть от 1 до 100 символов')
        .escape(),
    body('email')
        .optional()
        .trim()
        .normalizeEmail()
        .custom((value) => {
            if (!value) return true; // Опциональное поле
            return validator.isEmail(value);
        })
        .withMessage('Некорректный email'),
    body('phone')
        .optional()
        .trim()
        .isLength({ max: 20 })
        .withMessage('Телефон не может превышать 20 символов')
        .escape(),
    body('company')
        .optional()
        .trim()
        .isLength({ max: 100 })
        .withMessage('Название компании не может превышать 100 символов')
        .escape(),
    handleValidationErrors
];

/**
 * Валидация для создания/обновления колонки
 */
const validateColumn = [
    body('name')
        .trim()
        .notEmpty()
        .withMessage('Название колонки обязательно')
        .isLength({ min: 1, max: 50 })
        .withMessage('Название колонки должно быть от 1 до 50 символов')
        .escape(),
    handleValidationErrors
];

/**
 * Валидация ID параметра
 */
const validateId = [
    param('id')
        .isInt({ min: 1 })
        .withMessage('ID должен быть положительным числом')
        .toInt(),
    handleValidationErrors
];

/**
 * Валидация для создания/обновления проекта
 */
const validateProject = [
    body('name')
        .trim()
        .notEmpty()
        .withMessage('Название проекта обязательно')
        .isLength({ min: 1, max: 100 })
        .withMessage('Название проекта должно быть от 1 до 100 символов'),
    body('description')
        .optional({ nullable: true, checkFalsy: true })
        .trim()
        .isLength({ max: 1000 })
        .withMessage('Описание не может превышать 1000 символов'),
    body('client_id')
        .optional({ nullable: true, checkFalsy: true })
        .custom((value) => {
            if (value === null || value === undefined || value === '') {
                return true;
            }
            const num = parseInt(value);
            if (isNaN(num) || num < 1) {
                throw new Error('ID клиента должен быть положительным числом');
            }
            return true;
        })
        .toInt(),
    body('status')
        .optional()
        .isIn(['active', 'completed', 'cancelled', 'on_hold'])
        .withMessage('Статус должен быть: active, completed, cancelled или on_hold'),
    body('budget')
        .optional({ nullable: true })
        .custom((value) => {
            if (value === null || value === undefined || value === '') {
                return true;
            }
            const num = parseFloat(value);
            if (isNaN(num) || num < 0) {
                throw new Error('Бюджет должен быть неотрицательным числом');
            }
            return true;
        }),
    body('start_date')
        .optional()
        .custom((value) => {
            if (value === undefined || value === null || value === '') {
                return true;
            }
            return require('validator').isISO8601(value);
        })
        .withMessage('Дата начала должна быть в формате ISO 8601'),
    body('end_date')
        .optional()
        .custom((value) => {
            if (value === undefined || value === null || value === '') {
                return true;
            }
            return require('validator').isISO8601(value);
        })
        .withMessage('Дата окончания должна быть в формате ISO 8601'),
    handleValidationErrors
];

/**
 * Валидация для перемещения задачи
 */
const validateMoveTask = [
    body('column_id')
        .isInt({ min: 1 })
        .withMessage('ID колонки обязателен и должен быть положительным числом'),
    body('position')
        .isInt({ min: 0 })
        .withMessage('Позиция должна быть неотрицательным числом'),
    handleValidationErrors
];

/**
 * Валидация query параметров для поиска
 */
const validateSearchQuery = [
    query('limit')
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage('Limit должен быть от 1 до 100')
        .toInt(),
    query('offset')
        .optional()
        .isInt({ min: 0 })
        .withMessage('Offset должен быть неотрицательным числом')
        .toInt(),
    query('sortBy')
        .optional()
        .isIn(['name', 'created_at', 'email', 'company', 'title', 'amount', 'column_id', 'position'])
        .withMessage('Недопустимое поле для сортировки'),
    query('sortOrder')
        .optional()
        .isIn(['ASC', 'DESC'])
        .withMessage('SortOrder должен быть ASC или DESC'),
    handleValidationErrors
];

module.exports = {
    validateRegistration,
    validateLogin,
    validateTask,
    validateClient,
    validateColumn,
    validateProject,
    validateId,
    validateMoveTask,
    validateSearchQuery,
    handleValidationErrors
};

