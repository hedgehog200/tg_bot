from pydantic import BaseModel


class Product(BaseModel):
    id: str
    name: str
    description: str
    price: int  # в рублях
    image: str | None = None


# Демонстрационный каталог товаров
CATALOG: list[Product] = [
    Product(
        id="product_1",
        name="iPhone 15 Pro",
        description="Новейший смартфон с камерой 48 МП и чипом A17 Pro",
        price=99990,
        image="https://via.placeholder.com/300x300/007AFF/FFFFFF?text=iPhone",
    ),
    Product(
        id="product_2",
        name="MacBook Air M3",
        description="Ультратонкий ноутбук с процессором Apple M3",
        price=129990,
        image="https://via.placeholder.com/300x300/34C759/FFFFFF?text=MacBook",
    ),
    Product(
        id="product_3",
        name="AirPods Pro",
        description="Беспроводные наушники с активным шумоподавлением",
        price=24990,
        image="https://via.placeholder.com/300x300/FF9500/FFFFFF?text=AirPods",
    ),
    Product(
        id="product_4",
        name="Apple Watch Series 9",
        description="Умные часы с дисплеем Always-On и фитнес-трекингом",
        price=39990,
        image="https://via.placeholder.com/300x300/FF2D55/FFFFFF?text=Watch",
    ),
    Product(
        id="product_5",
        name="iPad Pro 12.9",
        description="Планшет с дисплеем Liquid Retina XDR и чипом M2",
        price=109990,
        image="https://via.placeholder.com/300x300/5856D6/FFFFFF?text=iPad",
    ),
    Product(
        id="product_6",
        name="Magic Keyboard",
        description="Клавиатура с подсветкой и трекпадом",
        price=29990,
        image="https://via.placeholder.com/300x300/FF3B30/FFFFFF?text=Keyboard",
    ),
    Product(
        id="product_7",
        name="AirTag 4-pack",
        description="Набор из 4 трекеров для отслеживания вещей",
        price=9990,
        image="https://via.placeholder.com/300x300/FFCC00/000000?text=AirTag",
    ),
    Product(
        id="product_8",
        name="Studio Display",
        description="27-дюймовый монитор 5K Retina с камерой Center Stage",
        price=199990,
        image="https://via.placeholder.com/300x300/32D74B/FFFFFF?text=Display",
    ),
]
