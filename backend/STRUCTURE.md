# 📁 Структура Backend

## Организация файлов

```
backend/
├── config/              # Конфигурационные файлы
│   └── database.js     # Подключение к БД
│
├── scripts/             # Утилиты и скрипты
│   ├── init-db.js              # Инициализация БД
│   ├── migrate.js              # Миграция БД
│   ├── migrate-audit-log.js    # Миграция аудита
│   ├── add-indexes.js           # Добавление индексов
│   ├── add-columns-user-id.js   # Миграция колонок
│   ├── backup-db.js             # Backup БД
│   ├── check-users.js           # Проверка пользователей
│   └── check-columns-structure.js # Проверка структуры
│
├── middleware/          # Express middleware
│   ├── auth.js          # JWT аутентификация
│   ├── cors.js          # CORS настройки
│   ├── rateLimiter.js   # Rate limiting
│   ├── validators.js    # Валидация (express-validator)
│   └── validateRequest.js # Старая валидация (deprecated)
│
├── routes/              # API маршруты
│   ├── auth.js         # Аутентификация
│   ├── tickets.js      # Сделки
│   ├── clients.js      # Клиенты
│   ├── columns.js      # Колонки
│   └── audit.js        # Аудит лог
│
├── utils/               # Утилиты
│   ├── logger.js        # Логирование
│   ├── dbAsync.js       # Async/await для БД
│   ├── auditLogger.js   # Аудит логгер
│   ├── cache.js         # Кеширование
│   ├── errorHandler.js  # Обработка ошибок
│   ├── searchFilters.js # Поиск и фильтрация
│   └── validation.js    # Функции валидации
│
├── __tests__/           # Тесты
│   ├── setup/          # Настройка тестов
│   ├── integration/    # Integration тесты
│   └── utils/          # Unit тесты
│
├── server.js           # Главный сервер (entry point)
├── jest.config.js      # Конфигурация Jest
├── package.json        # Зависимости и скрипты
└── kanban.db           # База данных SQLite
```

## Описание директорий

### `config/`
Конфигурационные файлы приложения:
- `database.js` - подключение к базе данных SQLite

### `scripts/`
Утилитарные скрипты для работы с БД:
- Инициализация, миграции, бэкапы, проверки

**Запуск через npm:**
```bash
npm run init-db        # Инициализация БД
npm run migrate        # Миграция
npm run backup         # Backup БД
npm run add-indexes    # Добавление индексов
```

### `middleware/`
Express middleware:
- Аутентификация (JWT)
- CORS настройки
- Rate limiting
- Валидация входных данных

### `routes/`
API endpoints, организованные по доменам:
- `auth.js` - регистрация, вход, проверка токена
- `tickets.js` - CRUD для сделок
- `clients.js` - CRUD для клиентов
- `columns.js` - CRUD для колонок
- `audit.js` - получение истории изменений

### `utils/`
Переиспользуемые утилиты:
- Логирование с ротацией
- Async обертки для БД
- Кеширование
- Обработка ошибок
- Поиск и фильтрация

## Принципы организации

1. **Разделение по назначению**: конфигурация, скрипты, middleware, роуты, утилиты
2. **Логическая группировка**: связанные файлы в одной директории
3. **Плоская структура**: не более 2-3 уровней вложенности
4. **Понятные названия**: директории отражают назначение файлов

## Пути импорта

### Из корня backend:
```javascript
const db = require('./config/database');
const logger = require('./utils/logger');
```

### Из scripts/:
```javascript
const db = require('../config/database');
const logger = require('../utils/logger');
```

### Из routes/:
```javascript
const authenticateToken = require('../middleware/auth');
const { validateTask } = require('../middleware/validators');
```

### Из utils/:
```javascript
const db = require('../config/database');
```

