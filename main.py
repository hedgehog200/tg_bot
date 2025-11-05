import asyncio
import threading
import uvicorn

from app.bot import run_long_polling
from app.config import settings
from backend.server import create_app


async def run_bot() -> None:
	await run_long_polling()


def run_api() -> None:
	uvicorn.run(create_app(), host=settings.host, port=settings.port, log_level="info")


if __name__ == "__main__":
    # При прямом запуске запускаем API и бота параллельно
	# Запускаем API в отдельном потоке
	api_thread = threading.Thread(target=run_api, daemon=True)
	api_thread.start()
	
	# Запускаем бота в основном потоке
	try:
		asyncio.run(run_bot())
	except KeyboardInterrupt:
		print("\nОстановка бота...")

