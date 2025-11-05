from aiogram import Bot, Dispatcher
from aiogram.exceptions import TelegramBadRequest
from aiogram.filters import CommandStart
from aiogram.types import Message, InlineKeyboardButton, WebAppInfo
from aiogram.utils.keyboard import InlineKeyboardBuilder

from app.config import settings


bot = Bot(token=settings.bot_token)
dp = Dispatcher()


@dp.message(CommandStart())
async def on_start(message: Message) -> None:
	# Проверяем, является ли URL HTTPS (Telegram требует HTTPS для Web App)
	if not settings.webapp_url.startswith("https://"):
		await message.answer(
			"⚠️ Для работы Web App необходим HTTPS URL.\n\n"
			"Для локальной разработки используйте cloudflared:\n"
			"`cloudflared tunnel --url http://localhost:8000`\n\n"
			"Затем установите переменную окружения:\n"
			"`$env:WEBAPP_URL=\"https://your-tunnel-url/webapp\"`\n\n"
			"Текущий URL: " + settings.webapp_url
		)
		return
	
	builder = InlineKeyboardBuilder()
	builder.add(
		InlineKeyboardButton(
			text="Открыть магазин",
			web_app=WebAppInfo(url=settings.webapp_url),
		)
	)
	try:
		await message.answer(
			"🎉 <b>Демонстрация Telegram Web App</b>\n\n"
			"Это пример современного Web App магазина с:\n"
			"✨ Каталогом товаров\n"
			"🛒 Корзиной покупок\n"
			"💳 Оформлением заказов\n"
			"📱 Адаптивным дизайном\n\n"
			"Нажмите кнопку ниже, чтобы открыть магазин!",
			reply_markup=builder.as_markup(),
			parse_mode="HTML",
		)
	except TelegramBadRequest as e:
		# Если все равно возникает ошибка, показываем сообщение без кнопки
		await message.answer(
			"⚠️ Ошибка при создании кнопки Web App.\n\n"
			"Убедитесь, что WEBAPP_URL использует HTTPS и доступен из интернета.\n\n"
			f"Ошибка: {str(e)}"
		)


async def run_long_polling() -> None:
	try:
		await dp.start_polling(bot)
	finally:
		await bot.session.close()

