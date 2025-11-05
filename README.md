# 🛍️ Telegram Web App - Демонстрационный проект

Полнофункциональный демо-магазин в Telegram Web App, демонстрирующий возможности создания современных веб-приложений внутри Telegram.

## ✨ Возможности

- 🎨 **Современный UI/UX** - адаптивный дизайн с поддержкой темной/светлой темы Telegram
- 📱 **Telegram Web App API** - интеграция с Telegram (вибрация, темы, данные пользователя)
- 🛒 **Каталог товаров** - сетка товаров с изображениями и описаниями
- 🛍️ **Корзина покупок** - добавление, изменение количества, удаление товаров
- 💳 **Оформление заказов** - отправка заказа с комментарием прямо в Telegram
- 📊 **Итоговая сумма** - автоматический расчет стоимости заказа
- 🔔 **Уведомления** - красивые всплывающие уведомления
- 📱 **Адаптивность** - работает на всех устройствах

## 🚀 Быстрый старт

### 1. Установка зависимостей

```powershell
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Настройка бота

1. Создайте бота у [@BotFather](https://t.me/BotFather)
2. Получите токен бота

### 3. Запуск туннеля (для локальной разработки)

Telegram требует HTTPS для Web App. Используйте cloudflared:

```powershell
.\start_tunnel.ps1
```

Скопируйте HTTPS URL из вывода (например: `https://xxxx-xxxx-xxxx.trycloudflare.com`)

### 4. Настройка переменных окружения

В PowerShell:

```powershell
$env:BOT_TOKEN="ваш_токен_от_BotFather"
$env:WEBAPP_URL="https://xxxx-xxxx-xxxx.trycloudflare.com/webapp"
$env:HOST="0.0.0.0"
$env:PORT="8000"
```

### 5. Запуск проекта

```powershell
python main.py
```

### 6. Тестирование

1. Откройте вашего бота в Telegram
2. Отправьте команду `/start`
3. Нажмите кнопку "Открыть магазин"
4. Изучите каталог, добавьте товары в корзину и оформите заказ!

## 📁 Структура проекта

```
web_app-tg/
├── app/
│   ├── bot.py          # Telegram бот (aiogram)
│   └── config.py       # Конфигурация
├── backend/
│   ├── server.py       # FastAPI сервер
│   └── products.py     # Каталог товаров
├── static/
│   ├── index.html      # HTML интерфейс
│   ├── app.js          # JavaScript логика
│   └── styles.css      # Стили
├── main.py             # Точка входа (запуск API + бота)
├── start_tunnel.ps1    # Скрипт запуска туннеля
└── requirements.txt    # Зависимости
```

## 🎯 Демонстрируемые возможности

### Telegram Web App API
- ✅ Интеграция с темой Telegram
- ✅ Вибрация (Haptic Feedback)
- ✅ Автоматическое расширение окна
- ✅ Получение данных пользователя
- ✅ Закрытие Web App после заказа

### Frontend
- ✅ Адаптивный дизайн (mobile-first)
- ✅ Темная/светлая тема
- ✅ Анимации и переходы
- ✅ Уведомления
- ✅ Корзина с управлением количеством

### Backend
- ✅ REST API (FastAPI)
- ✅ Обработка заказов
- ✅ Отправка сообщений в Telegram
- ✅ Валидация данных (Pydantic)

## 🛠️ Технологии

- **Backend:** Python 3.13+, FastAPI, aiogram 3
- **Frontend:** Vanilla JavaScript, Telegram Web App API
- **Styling:** CSS3 с переменными, адаптивный дизайн
- **Tunnel:** Cloudflared (для локальной разработки)

## 📝 Примечания

- Для локальной разработки нужен HTTPS туннель (cloudflared)
- В продакшене используйте реальный домен с SSL
- Для валидации `initData` в продакшене используйте официальную документацию Telegram

## 🎨 Кастомизация

### Добавление товаров

Отредактируйте `backend/products.py`:

```python
Product(
    id="product_new",
    name="Новый товар",
    description="Описание",
    price=1000,
    image="https://example.com/image.jpg",
)
```

### Изменение дизайна

Измените CSS переменные в `static/styles.css`:

```css
:root {
    --accent: #your-color;
    --bg: #your-bg;
}
```

## 📄 Лицензия

Демонстрационный проект для портфолио.

---

**Создано для демонстрации возможностей разработки Telegram Web App** 🚀
