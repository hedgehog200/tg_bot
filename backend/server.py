from fastapi import FastAPI, Request, HTTPException
from fastapi.responses import HTMLResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from aiogram import Bot

from app.config import settings
from backend.products import CATALOG, Product


app = FastAPI(title="Telegram Shop WebApp")

app.add_middleware(
	CORSMiddleware,
	allow_origins=["*"],
	allow_credentials=True,
	allow_methods=["*"],
	allow_headers=["*"]
)

app.mount("/static", StaticFiles(directory="static"), name="static")


@app.get("/")
async def root() -> dict:
	return {"status": "ok"}


@app.get("/webapp", response_class=HTMLResponse)
async def webapp_page() -> HTMLResponse:
	with open("static/index.html", "r", encoding="utf-8") as f:
		return HTMLResponse(f.read())


@app.get("/api/products", response_model=list[Product])
async def list_products() -> list[Product]:
	return CATALOG


class OrderItem(BaseModel):
	product_id: str
	quantity: int


class CreateOrderRequest(BaseModel):
	items: list[OrderItem]
	note: str | None = None
	init_data: str | None = None  # initData Telegram WebApp (необязательно)
	from_user_id: int | None = None  # запасной вариант, если init_data не валидировано


def format_order_message(order: CreateOrderRequest) -> str:
	total = 0
	lines: list[str] = [
		"🛒 <b>Новый заказ</b>",
		"",
		"<b>Товары:</b>"
	]
	
	for item in order.items:
		product = next((p for p in CATALOG if p.id == item.product_id), None)
		if product is None:
			continue
		item_total = product.price * item.quantity
		total += item_total
		lines.append(f"• {product.name} × {item.quantity} шт. — {item_total:,} ₽")
	
	lines.append("")
	lines.append(f"💰 <b>Итого: {total:,} ₽</b>")
	
	if order.note:
		lines.append("")
		lines.append(f"💬 <b>Комментарий:</b> {order.note}")
	
	return "\n".join(lines)


@app.post("/api/order")
async def create_order(payload: CreateOrderRequest, request: Request) -> dict:
	# В продакшене: проверяйте payload.init_data по документации Telegram.
	# Здесь используем from_user_id, переданный WebApp (initDataUnsafe.user.id).
	user_id = payload.from_user_id
	if not user_id:
		raise HTTPException(status_code=400, detail="from_user_id is required for demo")

	message_text = format_order_message(payload)
	bot = Bot(token=settings.bot_token)
	await bot.send_message(
		chat_id=user_id,
		text="✅ <b>Спасибо за заказ!</b>\n\nМы получили ваш заказ и обработаем его в ближайшее время.",
		parse_mode="HTML"
	)
	await bot.send_message(
		chat_id=user_id,
		text=message_text,
		parse_mode="HTML"
	)

	return {"ok": True}


def create_app() -> FastAPI:
	return app

