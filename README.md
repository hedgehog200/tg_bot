# 📝 Notes App - Vue.js + FastAPI

Небольшое веб-приложение для заметок на Vue.js и FastAPI.

## 🚀 Технологии

- **Frontend**: Vue.js 3 + Vite
- **Backend**: FastAPI (Python)
- **HTTP клиент**: Axios

## 📋 Возможности

- ✅ Создание заметок
- ✅ Редактирование заметок
- ✅ Удаление заметок
- ✅ Просмотр всех заметок
- ✅ Красивый современный UI

## 🛠️ Установка и запуск

### Backend (FastAPI)

1. **Активируйте виртуальное окружение:**
```powershell
.\venv\Scripts\Activate.ps1
```

2. **Установите зависимости:**
```powershell
cd backend
pip install -r requirements.txt
```

3. **Запустите сервер:**
```powershell
python main.py
```

Сервер запустится на `http://localhost:8000`

### Frontend (Vue.js)

1. **Установите Node.js** (если еще не установлен)
   - Скачайте с [nodejs.org](https://nodejs.org/)

2. **Установите зависимости:**
```powershell
cd frontend
npm install
```

3. **Запустите dev сервер:**
```powershell
npm run dev
```

Приложение откроется на `http://localhost:5173`

## 📁 Структура проекта

```
ClientFlow-V.2.0/
├── backend/
│   ├── main.py              # FastAPI приложение
│   └── requirements.txt      # Python зависимости
├── frontend/
│   ├── src/
│   │   ├── App.vue          # Главный компонент
│   │   ├── api.js           # API клиент
│   │   ├── main.js          # Точка входа
│   │   └── style.css        # Стили
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
└── README.md
```

## 🎯 Использование

1. Откройте приложение в браузере: `http://localhost:5173`
2. Введите заголовок и содержание заметки
3. Нажмите "Создать"
4. Для редактирования нажмите ✏️ на карточке заметки
5. Для удаления нажмите 🗑️

## 🔌 API Endpoints

- `GET /api/notes` - Получить все заметки
- `GET /api/notes/{id}` - Получить заметку по ID
- `POST /api/notes` - Создать заметку
- `PUT /api/notes/{id}` - Обновить заметку
- `DELETE /api/notes/{id}` - Удалить заметку

## 📝 Примеры запросов

### Создание заметки
```bash
curl -X POST http://localhost:8000/api/notes \
  -H "Content-Type: application/json" \
  -d '{"title": "Моя заметка", "content": "Текст заметки"}'
```

### Получение всех заметок
```bash
curl http://localhost:8000/api/notes
```

## 🚀 Сборка для продакшена

### Backend
```powershell
# Используйте uvicorn с production настройками
uvicorn main:app --host 0.0.0.0 --port 8000
```

### Frontend
```powershell
cd frontend
npm run build
```

Собранные файлы будут в папке `frontend/dist`

## 🎨 Особенности

- Современный адаптивный дизайн
- Градиентный фон
- Плавные анимации
- Форматирование дат
- Валидация форм

## 📦 Для портфолио

Этот проект демонстрирует:
- ✅ Создание REST API на FastAPI
- ✅ Работа с Vue.js 3 (Composition API)
- ✅ Интеграция фронтенда и бэкенда
- ✅ Работа с HTTP запросами (Axios)
- ✅ CORS настройка
- ✅ Современный UI/UX

---

**Приятного использования!** 🎉

