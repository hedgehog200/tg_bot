import os


def get_env(name: str, default: str | None = None) -> str:
	value = os.getenv(name, default)
	if value is None:
		raise RuntimeError(f"Missing required environment variable: {name}")
	return value


class Settings:
	bot_token: str
	webapp_url: str
	host: str
	port: int

	def __init__(self) -> None:
		self.bot_token = get_env("BOT_TOKEN", "7912580049:AAEdkcUWc4cgLbhXwnKTzoIelqPgv2I7vNk")
		self.webapp_url = get_env("WEBAPP_URL", "http://localhost:8000/webapp")
		self.host = os.getenv("HOST", "0.0.0.0")
		self.port = int(os.getenv("PORT", "8000"))


settings = Settings()

