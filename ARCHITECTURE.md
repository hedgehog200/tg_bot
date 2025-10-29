# 🏗️ Архитектура системы

## Визуальная схема

```
┌─────────────────────────────────────────────────────────────────────┐
│                         КЛИЕНТ (Браузер)                             │
│  ┌────────────────────────────────────────────────────────────┐    │
│  │  HTML5 + CSS3 + Vanilla JavaScript                         │    │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐        │    │
│  │  │  Auth UI    │  │  Clients UI │  │  Tickets UI │        │    │
│  │  │  (Формы)    │  │  (Список)   │  │  (Kanban)   │        │    │
│  │  └─────────────┘  └─────────────┘  └─────────────┘        │    │
│  │                                                            │    │
│  │  Class: KanbanApp                                         │    │
│  │  ├─ Аутентификация                                       │    │
│  │  ├─ Управление клиентами                                 │    │
│  │  ├─ Управление сделками                                   │    │
│  │  └─ Drag & Drop                                          │    │
│  └────────────────────────────────────────────────────────────┘    │
└───────────────────────────┬───────────────────────────────────────┘
                            │ HTTP REST API
                            │ (JSON)
┌───────────────────────────▼───────────────────────────────────────┐
│                      BACKEND (Node.js + Express)                    │
│  ┌──────────────────────────────────────────────────────────┐    │
│  │  Express Server (PORT 3000)                              │    │
│  │  ┌──────────────────────────────────────────────┐       │    │
│  │  │           Middleware Layer                    │       │    │
│  │  │  ├─ CORS                                      │       │    │
│  │  │  ├─ Body Parser                               │       │    │
│  │  │  └─ Auth (JWT)                                │       │    │
│  │  └──────────────────────────────────────────────┘       │    │
│  │                                                        │    │
│  │  ┌──────────────────────────────────────────────┐    │    │
│  │  │              Route Handlers                    │    │    │
│  │  │  📍 /api/auth       → auth.js                 │    │    │
│  │  │  📍 /api/clients    → clients.js              │    │    │
│  │  │  📍 /api/tickets    → tickets.js              │    │    │
│  │  │  📍 /api/columns    → columns.js               │    │    │
│  │  └──────────────────────────────────────────────┘    │    │
│  └────────────────────┬───────────────────────────────────┘    │
└───────────────────────┼───────────────────────────────────────────┘
                        │ SQL Queries
┌───────────────────────▼───────────────────────────────────────────┐
│                    DATABASE (SQLite)                                │
│  ┌──────────────┬──────────────┬──────────────┬─────────────┐    │
│  │   users      │   clients    │  tickets    │  columns    │    │
│  │  ┌────────┐  │  ┌────────┐  │  ┌────────┐  │  ┌────────┐ │    │
│  │  │id      │  │  │id      │  │  │id      │  │  │id      │ │    │
│  │  │username│  │  │name    │  │  │title   │  │  │name    │ │    │
│  │  │password│  │  │email   │  │  │descr   │  │  │position│ │    │
│  │  └─┬──────┘  │  │phone   │  │  │col_id  │  │  └────────┘ │    │
│  └────┼─────────┘  │company │  │  │client_ │  │              │    │
│       │            │user_id │  │  │  id    │  │              │    │
│       │            └───┬────┘  │  │amount  │  │              │    │
│       │                │       └──┴────────┘  │              │    │
│       └────────────────┴────────────────────┘              │    │
│                                                            │    │
│  Foreign Keys:                                             │    │
│  ✅ user_id → users(id)                                    │    │
│  ✅ column_id → columns(id)                                │    │
│  ✅ client_id → clients(id)                                │    │
└────────────────────────────────────────────────────────────┘
```

## Поток данных

### Сценарий 1: Регистрация
```
User → [POST /api/auth/register]
     → Express Router
     → auth.js (хеширование пароля)
     → database.js (INSERT INTO users)
     → SQLite (создание записи)
     ← JWT Token
     ← Response
```

### Сценарий 2: Добавление клиента
```
User → [POST /api/clients]
     → Middleware (JWT проверка)
     → clients.js (валидация)
     → database.js (INSERT INTO clients)
     → SQLite (создание записи)
     ← Created Client
     ← Response
```

### Сценарий 3: Получение сделок с клиентами
```
User → [GET /api/tickets]
     → Middleware (JWT проверка)
     → tickets.js
     → SQL JOIN:
       SELECT t.*, 
              cl.name as client_name,
              cl.company as client_company
       FROM tickets t
       LEFT JOIN clients cl ON t.client_id = cl.id
       WHERE t.user_id = ?
     → SQLite
     ← Array of Tickets with Client Data
     ← Response
```

## Модульная структура

### Frontend модули

```
KanbanApp Class
│
├─ 🟢 Authentication Module
│  ├─ init()
│  ├─ verifyToken()
│  ├─ handleLogin()
│  ├─ handleRegister()
│  └─ logout()
│
├─ 🟡 Clients Module
│  ├─ loadClients()
│  ├─ showClientsModal()
│  ├─ renderClientsList()
│  ├─ showClientForm()
│  ├─ handleClientSubmit()
│  └─ deleteClient()
│
├─ 🔵 Tickets Module
│  ├─ renderColumns()
│  ├─ createTaskCard()
│  ├─ showTaskModal()
│  ├─ handleTaskSubmit()
│  ├─ moveTask()
│  └─ deleteTask()
│
└─ 🟣 Drag & Drop Module
   ├─ setupDragAndDrop()
   ├─ handleDragStart()
   ├─ handleDrop()
   ├─ handleTouchStart()
   └─ handleTouchMove()
```

### Backend модули

```
Express Application
│
├─ 📍 /api/auth (auth.js)
│  ├─ POST /register
│  ├─ POST /login
│  └─ GET /verify
│
├─ 📍 /api/clients (clients.js)
│  ├─ GET /
│  ├─ GET /:id
│  ├─ POST /
│  ├─ PUT /:id
│  └─ DELETE /:id
│
├─ 📍 /api/tickets (tickets.js)
│  ├─ GET /
│  ├─ POST /
│  ├─ PUT /:id
│  ├─ PATCH /:id/move
│  └─ DELETE /:id
│
└─ 📍 /api/columns (columns.js)
   ├─ GET /
   ├─ POST /
   ├─ PUT /:id
   └─ DELETE /:id
```

## Связи данных (ER диаграмма)

```
┌─────────────┐
│    users    │
│  ┌────────┐ │
│  │ id (PK)│ │
│  │ username│ │
│  │ password│ │
│  └───┬────┘ │
└──────┼──────┘
       │ 1
       │
       │ ∞
┌──────┴─────┐     ┌──────────────┐
│   clients  │     │   tickets    │
│  ┌────────┐│     │  ┌─────────┐ │
│  │ id (PK)││     │  │ id (PK)│ │
│  │ name   ││     │  │ title  │ │
│  │ email  ││ 1    │  │ descr  │ │ ∞
│  │ phone  ││←────│  │ col_id │ │
│  │company ││     │  │user_id │ │
│  │user_id ││     │  │client_ │ │
│  └────────┘│     │  │  id    │ │
└────────────┘     │  │amount  │ │
                   │  └────────┘ │
                   └──────┬──────┘
                          │
                          │ ∞
                   ┌──────┴──────┐
                   │   columns   │
                   │  ┌─────────┐│
                   │  │ id (PK) ││
                   │  │ name    ││
                   │  │position ││
                   │  └─────────┘│
                   └─────────────┘
```

## Технологический стек

```
┌─────────────────────────────────────────┐
│           Presentation Layer             │
├─────────────────────────────────────────┤
│  HTML5 + CSS3 + Vanilla JavaScript      │
│  Font Awesome + Google Fonts            │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│          Application Layer              │
├─────────────────────────────────────────┤
│  Express.js (Node.js)                   │
│  ├─ CORS Middleware                     │
│  ├─ Body Parser                        │
│  └─ JWT Authentication                 │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│           Data Layer                    │
├─────────────────────────────────────────┤
│  SQLite Database                        │
│  ├─ Users                               │
│  ├─ Clients                             │
│  ├─ Tickets                             │
│  └─ Columns                             │
└─────────────────────────────────────────┘
```

## Процесс аутентификации

```
┌──────────┐
│  Client  │
└────┬─────┘
     │ 1. POST /api/auth/register
     │    { username, password }
     │
     ↓
┌─────────────────────┐
│   auth.js (router)  │
│  ┌────────────────┐ │
│  │ 1. Validate    │ │
│  │ 2. Check if    │ │
│  │    exists      │ │
│  │ 3. Hash pass   │ │
│  │ 4. Save user   │ │
│  │ 5. Generate    │ │
│  │    JWT token   │ │
│  └────────────────┘ │
└────┬────────────────┘
     │ 2. JWT Token
     │
     ↓
┌──────────┐
│  Client  │
│  (Local) │
│  Storage │
└────┬─────┘
     │ 3. Store token
     │
     ↓
     │ 4. Use token for requests
     │    Authorization: Bearer TOKEN
     │
     ↓
┌─────────────────────┐
│  auth middleware    │
│  ┌────────────────┐ │
│  │ 1. Extract    │ │
│  │    token       │ │
│  │ 2. Verify     │ │
│  │ 3. Extract    │ │
│  │    user data  │ │
│  └────────────────┘ │
└─────────────────────┘
```

## Производительность

### Оптимизации

1. **Кеширование запросов**
```javascript
async cachedApiRequest(endpoint, options) {
    const cacheKey = `${endpoint}-${JSON.stringify(options)}`;
    if (cache.has(cacheKey)) {
        return cache.get(cacheKey);
    }
    const response = await apiRequest(endpoint, options);
    cache.set(cacheKey, response);
    return response;
}
```

2. **Параллельная загрузка данных**
```javascript
const [columns, tasks, clients] = await Promise.all([
    fetch('/api/columns'),
    fetch('/api/tickets'),
    fetch('/api/clients')
]);
```

3. **Оптимистичные обновления UI**
- UI обновляется сразу
- Запрос к серверу в фоне
- Откат при ошибке

### Метрики

| Операция | Время выполнения |
|----------|------------------|
| Регистрация | ~100ms |
| Вход | ~150ms |
| Загрузка клиентов | ~50ms |
| Создание сделки | ~80ms |
| Перемещение (PATCH) | ~60ms |

---

**Версия:** 2.0.0  
**Дата:** 2024

