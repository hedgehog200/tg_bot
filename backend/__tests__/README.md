# Тесты

Этот директорий содержит все тесты для проекта.

## Структура

```
__tests__/
├── setup/
│   ├── testDb.js        # Утилиты для тестовой БД
│   └── jest.setup.js    # Глобальная настройка Jest
├── integration/         # Integration тесты API endpoints
│   ├── auth.test.js
│   ├── tickets.test.js
│   ├── clients.test.js
│   └── columns.test.js
└── utils/               # Unit тесты утилит
    └── logger.test.js
```

## Команды

```bash
# Запустить все тесты
npm test

# Запустить тесты в watch режиме
npm run test:watch

# Запустить тесты с покрытием
npm run test:coverage

# Запустить только unit тесты
npm test -- __tests__/utils

# Запустить только integration тесты
npm test -- __tests__/integration
```

## Тестовое покрытие

Отчет о покрытии генерируется командой `npm run test:coverage` и сохраняется в:
- `coverage/index.html` - HTML отчет (откройте в браузере)
- `coverage/lcov.info` - LCOV формат (для CI/CD)
- Консольный вывод с процентами покрытия

## Как писать тесты

### Unit тесты
Тестируют отдельные функции/утилиты без внешних зависимостей.

Пример:
```javascript
describe('FunctionName', () => {
    test('должен делать что-то', () => {
        const result = functionName(input);
        expect(result).toBe(expected);
    });
});
```

### Integration тесты
Тестируют полные API endpoints с реальной БД (но изолированной тестовой).

Пример:
```javascript
test('должен создать ресурс', async () => {
    const response = await request(app)
        .post('/api/resource')
        .set('Authorization', `Bearer ${token}`)
        .send({ data: 'value' });
    
    expect(response.status).toBe(201);
    expect(response.body).toHaveProperty('id');
});
```

## Примечания

- Все тесты используют изолированную тестовую БД (`test.db`)
- Тестовая БД автоматически создается и очищается
- В тестах отключено файловое логирование

