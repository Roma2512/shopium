#!/usr/bin/env python3
"""
Генератор тестовых данных для Shopium.

- Реалистичный каталог товаров и генерация пользователей, продавцов,
  категорий, товаров, заказов, корзин и отзывов.
- Изображения товаров и аватарки пользователей/магазинов скачиваются
  из интернета, обрабатываются и сохраняются в web/assets.
- В конце создаётся администратор: admin / testtest.

Все операции с БД выполняются только через методы web/libs/database.
Никаких прямых обращений к SESSION/sqlalchemy в этом файле нет.

Запуск (из любой директории):
    python web/generator.py
    python web/generator.py --products 40 --users 30
"""
from __future__ import annotations

import argparse
import hashlib
import io
import json
import os
import random
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image, ImageOps

# database.db находится в web/, а engine использует относительный путь.
WEB_DIR = Path(__file__).resolve().parent
PROJECT_DIR = WEB_DIR.parent
os.chdir(WEB_DIR)
if str(PROJECT_DIR) not in sys.path:
    sys.path.insert(0, str(PROJECT_DIR))

from web.libs.database import (  # noqa: E402
    add_category,
    add_user,
    add_seller,
    add_product,
    add_order,
    add_review,
    add_cart_item,
    get_categories,
    get_products,
    get_user_by_username,
    get_user_by_email,
    update_order_status,
    update_user,
    get_sellers,
    search_products,
)
from web.libs.utils import hash_password  # noqa: E402

random.seed()

USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
)


# =========================
# Каталог товаров
# =========================

CATALOG_CATEGORIES = [
    "Электроника",
    "Смартфоны и гаджеты",
    "Бытовая техника",
    "Одежда и обувь",
    "Красота и здоровье",
    "Дом и сад",
    "Продукты питания",
    "Детские товары",
    "Спорт и отдых",
    "Книги и канцелярия",
    "Автотовары",
    "Товары для животных",
]

FALLBACK_PRODUCTS = [
    ("Наушники беспроводные TWS Pro, Bluetooth 5.3, шумоподавление", 2490, "Электроника",
     "Полностью беспроводные наушники с активным шумоподавлением, кейсом для зарядки и до 30 часов работы от одного заряда. Подходят для звонков и прослушивания музыки."),
    ("Смартфон 128 ГБ, AMOLED 120 Гц, камера 50 Мп", 18990, "Смартфоны и гаджеты",
     "Современный смартфон с ярким AMOLED-экраном, быстрой зарядкой 67 Вт, NFC и защитой от влаги IP54. В комплекте чехол и защитное стекло."),
    ("Кофеварка капельная 1,5 л с таймером", 3790, "Бытовая техника",
     "Капельная кофеварка для дома и офиса. Стеклянный кувшин с разметкой, поддержание тепла и программируемый таймер приготовления."),
    ("Кроссовки мужские спортивные дышащие", 3290, "Одежда и обувь",
     "Лёгкие кроссовки с сетчатым верхом и амортизирующей подошвой. Подходят для бега, прогулок и повседневной носки."),
    ("Рюкзак городской 25 л, водоотталкивающий", 1990, "Одежда и обувь",
     "Городской рюкзак с отделением для ноутбука 15,6\", USB-разъёмом и потайным карманом. Плотная водоотталкивающая ткань."),
    ("Пылесос вертикальный беспроводной 450 Вт", 8990, "Бытовая техника",
     "Вертикальный аккумуляторный пылесос с HEPA-фильтром, насадками для пола и мебели. Работает до 45 минут."),
    ("Умные часы с пульсометром и GPS", 5490, "Смартфоны и гаджеты",
     "Смарт-часы с AMOLED-экраном, измерением пульса и кислорода в крови, звонками через Bluetooth и защитой IP68."),
    ("Электрочайник стеклянный 1,7 л с подсветкой", 1290, "Бытовая техника",
     "Стеклянный чайник с подсветкой, скрытым нагревательным элементом и защитой от включения без воды."),
    ("Футболка хлопковая оверсайз, унисекс", 790, "Одежда и обувь",
     "Базовая футболка из 100% хлопка плотностью 200 г/м². Свободный крой, стойкий к стирке принт."),
    ("Джинсы прямые с высокой посадкой", 2790, "Одежда и обувь",
     "Классические джинсы из плотного денима с удобной посадкой и пятью карманами. Подходят на каждый день."),
    ("Шампунь для укрепления волос 400 мл", 690, "Красота и здоровье",
     "Шампунь с комплексом витаминов и экстрактом крапивы. Уменьшает выпадение, придаёт объём и блеск."),
    ("Крем для лица увлажняющий с гиалуроновой кислотой", 890, "Красота и здоровье",
     "Лёгкий увлажняющий крем с гиалуроновой кислотой и пантенолом. Быстро впитывается, подходит для чувствительной кожи."),
    ("Набор полотенец махровых 3 шт.", 1190, "Дом и сад",
     "Мягкие махровые полотенца из 100% хлопка: два для лица и одно банное. Быстро сохнут и не теряют цвет."),
    ("Лампа настольная LED с регулировкой яркости", 1590, "Дом и сад",
     "Светодиодная лампа с тремя режимами цвета, плавной регулировкой яркости и USB-портом для зарядки."),
    ("Органайзер для хранения вещей, 6 секций", 990, "Дом и сад",
     "Складной органайзер из плотного нетканого материала для одежды, белья и мелочей."),
    ("Кофе в зёрнах арабика 1 кг, средняя обжарка", 1490, "Продукты питания",
     "100% арабика из отборных зёрен. Насыщенный вкус с шоколадными и ореховыми нотками, подходит для эспрессо и фильтра."),
    ("Оливковое масло Extra Virgin 500 мл", 890, "Продукты питания",
     "Нерафинированное оливковое масло первого холодного отжима. Идеально для салатов и заправок."),
    ("Конструктор развивающий 500 деталей", 1890, "Детские товары",
     "Яркий конструктор для развития мелкой моторики и воображения. Все детали безопасны и совместимы между собой."),
    ("Машинка-каталка детская с ручкой", 3490, "Детские товары",
     "Удобная каталка для малышей с поворотным рулём, подставкой для ног и родительской ручкой."),
    ("Коврик для йоги нескользящий 8 мм", 1290, "Спорт и отдых",
     "Нескользящий коврик из TPE с разметкой и ремешком для переноски. Подходит для йоги, пилатеса и фитнеса."),
    ("Гантели разборные 2×5 кг, набор", 2790, "Спорт и отдых",
     "Набор разборных гантелей с обрезиненными дисками и замками. Позволяет регулировать нагрузку."),
    ("Ежедневник недатированный А5, 365 страниц", 590, "Книги и канцелярия",
     "Твёрдая обложка, офсетная бумага, лента-закладка и резинка. Подходит для планирования и заметок."),
    ("Автомобильный держатель для телефона магнитный", 890, "Автотовары",
     "Магнитный держатель на дефлектор с поворотным механизмом 360°. Надёжно фиксирует смартфон в дороге."),
    ("Компрессор автомобильный 12 В с манометром", 2290, "Автотовары",
     "Портативный компрессор для подкачки шин с цифровым манометром и фонариком. В комплекте насадки."),
    ("Корм сухой для кошек 2 кг, курица", 1090, "Товары для животных",
     "Полнорационный сухой корм с курицей для взрослых кошек. Содержит таурин и витамины для здоровья шерсти."),
    ("Лежанка для собак и кошек мягкая, 80×60 см", 1790, "Товары для животных",
     "Мягкая лежанка с бортиками и съёмным чехлом на молнии. Материал приятный на ощупь и легко чистится."),
]

ASSETS_PRODUCTS = WEB_DIR / "assets" / "products"
ASSETS_AVATARS = WEB_DIR / "assets" / "avatars"
ASSETS_PRODUCTS.mkdir(parents=True, exist_ok=True)
ASSETS_AVATARS.mkdir(parents=True, exist_ok=True)

FEMALE_NAMES = {
    "Анна", "Мария", "Екатерина", "Ольга", "Наталья", "Елена", "Татьяна",
    "Юлия", "Ксения", "Полина", "Дарья", "Евгения", "Виктория",
}

PRODUCT_QUERY_KEYWORDS = [
    (("наушник",), "wireless headphones"),
    (("смартфон",), "smartphone"),
    (("кофеварка",), "coffee maker"),
    (("кроссовк",), "sneakers"),
    (("рюкзак",), "backpack"),
    (("пылесос",), "vacuum cleaner"),
    (("умные часы", "часы"), "smartwatch"),
    (("чайник",), "electric kettle"),
    (("футболк",), "t-shirt"),
    (("джинсы",), "jeans"),
    (("шампунь",), "shampoo bottle"),
    (("крем",), "face cream cosmetics"),
    (("полотенц",), "towels"),
    (("лампа",), "desk lamp"),
    (("органайзер",), "storage organizer"),
    (("кофе",), "coffee beans"),
    (("масло",), "olive oil bottle"),
    (("конструктор",), "building blocks toy"),
    (("каталка",), "toy car"),
    (("коврик",), "yoga mat"),
    (("гантели",), "dumbbells"),
    (("ежедневник",), "notebook planner"),
    (("держатель",), "car phone holder"),
    (("компрессор",), "car tire compressor"),
    (("корм",), "cat food"),
    (("лежанка",), "pet bed"),
]

CATEGORY_QUERY = {
    "Электроника": "electronics product",
    "Смартфоны и гаджеты": "smartphone gadget",
    "Бытовая техника": "home appliance",
    "Одежда и обувь": "fashion clothing shoes",
    "Красота и здоровье": "cosmetics beauty product",
    "Дом и сад": "home interior decor",
    "Продукты питания": "food grocery product",
    "Детские товары": "children toys",
    "Спорт и отдых": "sport fitness equipment",
    "Книги и канцелярия": "books stationery",
    "Автотовары": "car accessories",
    "Товары для животных": "pet supplies",
}


def english_search_query(title: str, category: str) -> str:
    text = str(title).lower()
    for keywords, query in PRODUCT_QUERY_KEYWORDS:
        if any(keyword in text for keyword in keywords):
            return query
    return CATEGORY_QUERY.get(category, "product")


def _save_webp(image: Image.Image, directory: Path) -> str:
    """Сохраняет изображение в WEBP и возвращает имя файла (как в API)."""
    if image.mode != "RGBA":
        image = image.convert("RGBA")
    buffer = io.BytesIO()
    image.save(buffer, format="WEBP", quality=90)
    data = buffer.getvalue()
    filename = hashlib.sha256(data).hexdigest()
    path = directory / filename
    if not path.exists():
        path.write_bytes(data)
    return filename


def _http_get(url: str, timeout: float = 8.0, max_size: int = 2 * 1024 * 1024) -> bytes | None:
    if not url or not str(url).startswith(("http://", "https://")):
        return None
    request = urllib.request.Request(
        url,
        headers={
            "User-Agent": "ShopiumGenerator/1.0 (https://shopium.local; admin@shopium.local)",
            "Accept": "*/*",
        },
    )
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            raw = response.read(max_size + 1)
            if not raw or len(raw) > max_size:
                return None
            return raw
    except Exception:
        return None


def _download_bytes(url: str, timeout: float = 8.0, max_size: int = 12 * 1024 * 1024) -> bytes | None:
    return _http_get(url, timeout=timeout, max_size=max_size)


def _image_from_url(url: str, size: int) -> Image.Image | None:
    raw = _download_bytes(url)
    if not raw:
        return None
    try:
        with Image.open(io.BytesIO(raw)) as img:
            img = img.convert("RGBA")
            return ImageOps.fit(img, (size, size), method=Image.Resampling.LANCZOS)
    except Exception:
        return None


class ImageSearch:
    """Поиск изображений в интернете (Wikimedia Commons + Openverse)."""

    _cache: dict[str, list[str]] = {}

    @staticmethod
    def _wikimedia_titles(query: str, limit: int) -> list[str]:
        url = (
            "https://api.wikimedia.org/core/v1/commons/search/page?"
            + urllib.parse.urlencode({"q": f"{query} filetype:bitmap", "limit": limit})
        )
        raw = _http_get(url)
        if not raw:
            return []
        try:
            data = json.loads(raw.decode("utf-8", errors="replace"))
        except Exception:
            return []
        titles = []
        for page in data.get("pages", []):
            key = page.get("key") or page.get("title") or ""
            if key.startswith("File:"):
                titles.append(key)
        return titles

    @staticmethod
    def _wikimedia_urls(titles: list[str], width: int = 1024) -> list[str]:
        if not titles:
            return []
        url = (
            "https://commons.wikimedia.org/w/api.php?"
            + urllib.parse.urlencode({
                "action": "query",
                "prop": "imageinfo",
                "iiprop": "url",
                "iiurlwidth": width,
                "format": "json",
                "titles": "|".join(titles),
            })
        )
        raw = _http_get(url)
        if not raw:
            return []
        try:
            data = json.loads(raw.decode("utf-8", errors="replace"))
        except Exception:
            return []
        result = []
        for page in data.get("query", {}).get("pages", {}).values():
            info = (page.get("imageinfo") or [{}])[0]
            image_url = info.get("thumburl") or info.get("url")
            if image_url:
                result.append(image_url.split("?")[0])
        return result

    @staticmethod
    def _openverse_urls(query: str, limit: int) -> list[str]:
        url = "https://api.openverse.org/v1/images/?" + urllib.parse.urlencode({
            "q": query,
            "page_size": max(limit, 5),
        })
        raw = _http_get(url, timeout=10.0)
        if not raw:
            return []
        try:
            data = json.loads(raw.decode("utf-8", errors="replace"))
        except Exception:
            return []
        urls = []
        for item in data.get("results", []):
            image_url = item.get("url")
            if image_url:
                urls.append(image_url)
        return urls

    @classmethod
    def search(cls, query: str, limit: int = 3) -> list[str]:
        query = (query or "").strip()
        if not query:
            return []
        if query in cls._cache:
            return cls._cache[query][:limit]
        urls: list[str] = []
        try:
            titles = cls._wikimedia_titles(query, limit=max(limit * 2, 6))
            urls = cls._wikimedia_urls(titles, width=1200)
        except Exception:
            urls = []
        if len(urls) < limit:
            try:
                for url in cls._openverse_urls(query, limit):
                    if url not in urls:
                        urls.append(url)
            except Exception:
                pass
        cls._cache[query] = urls
        return urls[:limit]


def save_product_images(urls: list[str], title: str, category: str, max_count: int = 3,
                        query: str | None = None) -> list[str]:
    """Скачивает несколько изображений товара из интернета в assets/products."""
    filenames: list[str] = []
    candidates = list(urls or [])
    if len(candidates) < max_count + 2:
        search_query = query or english_search_query(title, category)
        for url in ImageSearch.search(search_query, limit=max_count + 3):
            if url not in candidates:
                candidates.append(url)

    for url in candidates:
        if len(filenames) >= max_count:
            break
        downloaded = _image_from_url(str(url), 1024)
        if downloaded is None:
            continue
        filename = _save_webp(downloaded, ASSETS_PRODUCTS)
        if filename not in filenames:
            filenames.append(filename)
    return filenames


def _randomuser_avatar_url(name: str, search_name: str | None = None) -> str:
    seed_text = search_name or name or "User"
    seed = int(hashlib.sha256(seed_text.encode("utf-8")).hexdigest()[:8], 16)
    first_name = (name or "").strip().split()[0] if (name or "").strip() else ""
    gender = "women" if first_name in FEMALE_NAMES else "men"
    return f"https://randomuser.me/api/portraits/{gender}/{seed % 90}.jpg"


def save_avatar(name: str, is_store: bool = False) -> str:
    """Скачивает аватар пользователя или магазина из интернета."""
    candidates: list[str] = []
    if is_store:
        candidates.extend(ImageSearch.search("shop storefront", limit=10))
    candidates.append(_randomuser_avatar_url(name))
    for url in candidates:
        downloaded = _image_from_url(url, 512)
        if downloaded is not None:
            return _save_webp(downloaded, ASSETS_AVATARS)
    return ""


def build_fallback_catalog(count: int) -> list[dict]:
    catalog = []
    for title, price, category, description in FALLBACK_PRODUCTS:
        catalog.append({
            "title": title,
            "price": float(price),
            "description": description,
            "images": [],
            "search_query": english_search_query(title, category),
            "category": category,
        })
    random.shuffle(catalog)
    return catalog[:count]


def guess_category(title: str, description: str = "") -> str:
    text = f"{title} {description}".lower()
    rules = [
        (("наушник", "колонк", "телевизор", "монитор", "клавиатур", "мышь"), "Электроника"),
        (("смартфон", "телефон", "часы", "планшет", "пауэрбанк", "гаджет"), "Смартфоны и гаджеты"),
        (("кофевар", "чайник", "пылесос", "микроволн", "блендер", "стиральн", "холодильник"), "Бытовая техника"),
        (("кроссовк", "футболк", "джинс", "рюкзак", "куртк", "платье", "обувь"), "Одежда и обувь"),
        (("шампун", "крем", "маск", "духи", "зубн", "сыворотк", "гель"), "Красота и здоровье"),
        (("полотенц", "ламп", "органайзер", "подушк", "плед", "посуд"), "Дом и сад"),
        (("кофе", "масло", "чай", "шоколад", "печень", "молоко", "соль"), "Продукты питания"),
        (("конструктор", "каталк", "кукл", "мягк", "пазл", "подгузник"), "Детские товары"),
        (("йог", "гантел", "мяч", "велосипед", "тур", "спорт"), "Спорт и отдых"),
        (("ежедневник", "книг", "ручк", "тетрад", "блокнот"), "Книги и канцелярия"),
        (("автомобил", "компрессор", "держател", "коврик", "масло моторн"), "Автотовары"),
        (("корм", "лежанк", "ошейник", "когтеточк", "поилк"), "Товары для животных"),
    ]
    for keywords, category in rules:
        if any(keyword in text for keyword in keywords):
            return category
    return random.choice(CATALOG_CATEGORIES)


# =========================
# Реалистичные тестовые данные
# =========================

FIRST_NAMES = [
    "Алексей", "Дмитрий", "Иван", "Сергей", "Андрей", "Максим", "Артём",
    "Михаил", "Никита", "Егор", "Анна", "Мария", "Екатерина", "Ольга",
    "Наталья", "Елена", "Татьяна", "Юлия", "Ксения", "Полина", "Илья",
    "Роман", "Кирилл", "Владимир", "Дарья", "Евгения", "Виктория",
]

LAST_NAMES = [
    "Иванов", "Петров", "Сидоров", "Смирнов", "Кузнецов", "Попов",
    "Васильев", "Соколов", "Михайлов", "Новиков", "Фёдоров", "Морозов",
    "Волков", "Алексеев", "Лебедев", "Семёнов", "Егоров", "Павлов",
    "Козлов", "Степанов", "Николаев", "Орлов", "Андреев", "Макаров",
]

STORES = [
    "Shopium Маркет", "ТехноМир", "Дом Уюта", "SportLine", "Beauty Box",
    "Кроха и Я", "АвтоДрайв", "Книжный Дом", "Питомец Плюс", "FreshFood",
    "GadgetLab", "Модный Стиль",
]

AVATAR_COLORS = ["4f46e5", "0ea5e9", "10b981", "f59e0b", "ef4444", "8b5cf6", "ec4899"]

REVIEW_COMMENTS = {
    5: [
        "Отличный товар, полностью соответствует описанию!",
        "Пользуюсь уже неделю — очень доволен(на), рекомендую.",
        "Качество на высоте, доставка быстрая. Спасибо продавцу!",
        "Пришло всё целое, упаковано хорошо. Покупкой доволен(на).",
        "Лучшее соотношение цены и качества, буду заказывать ещё.",
        "Именно то, что искал(а). Всё работает отлично, пять звёзд.",
    ],
    4: [
        "Хороший товар, но упаковка могла быть надёжнее.",
        "В целом доволен(на), но немного отличается цвет от фото.",
        "Качественно, однако доставка заняла больше времени, чем ожидалось.",
        "Нормальная вещь за свои деньги, мелкие недочёты есть.",
        "Понравилось, но инструкция могла быть понятнее.",
    ],
    3: [
        "Средний вариант: есть и плюсы, и минусы.",
        "Ожидал(а) немного большего, но пользоваться можно.",
        "Товар нормальный, но не уверен(а), что куплю снова.",
        "Не плохо и не хорошо, цена завышена.",
    ],
    2: [
        "Качество не устроило, есть заметные недостатки.",
        "Пришло с царапиной, пришлось оформлять возврат.",
        "Описание не совсем соответствует реальности.",
        "Работает, но нестабильно. Разочарован(а).",
    ],
    1: [
        "Товар пришёл сломанным, очень разочарован(а).",
        "Полный брак, деньги вернули с трудом.",
        "Не рекомендую: качество ужасное.",
        "Совсем не то, что было на фото.",
    ],
}

CITIES = ["Москва", "Санкт-Петербург", "Новосибирск", "Екатеринбург", "Казань", "Самара", "Краснодар", "Нижний Новгород"]


def random_user_data(index: int, role: str = "customer"):
    first = random.choice(FIRST_NAMES)
    last = random.choice(LAST_NAMES)
    translit_map = {
        "а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "е": "e", "ё": "e",
        "ж": "zh", "з": "z", "и": "i", "й": "y", "к": "k", "л": "l", "м": "m",
        "н": "n", "о": "o", "п": "p", "р": "r", "с": "s", "т": "t", "у": "u",
        "ф": "f", "х": "h", "ц": "c", "ч": "ch", "ш": "sh", "щ": "sch", "ъ": "",
        "ы": "y", "ь": "", "э": "e", "ю": "yu", "я": "ya",
    }

    def translit(text: str) -> str:
        return "".join(translit_map.get(ch, ch) for ch in text.lower())

    username = f"{translit(first)}_{translit(last)}_{index}{random.randint(10, 99)}"
    username = re.sub(r"[^a-zA-Z0-9_]", "", username)[:32]
    email = f"{username}@{random.choice(['mail.ru', 'yandex.ru', 'gmail.com', 'inbox.ru'])}"
    password = hash_password(random.choice(["qwerty123", "password123", "shopium2026", "Test12345"]))
    return {
        "username": username,
        "email": email,
        "password": password,
        "role": role,
        "first": first,
        "last": last,
    }


def ensure_categories() -> dict[str, int]:
    existing = {category.name: category.id for category in get_categories()}
    for name in CATALOG_CATEGORIES:
        if name not in existing:
            created = add_category(name)
            if created:
                existing[name] = created.id
        else:
            # Категория уже есть — id актуален.
            pass
    # Перечитываем на случай, если get_categories вернул не всё.
    return {category.name: category.id for category in get_categories()}


def create_sellers(count: int) -> list:
    sellers = []
    used_store_names = {seller.store_name for seller in get_sellers()}
    store_pool = [name for name in STORES if name not in used_store_names]
    for i in range(count):
        user_data = random_user_data(1000 + i, role="seller")
        if get_user_by_email(user_data["email"]) or get_user_by_username(user_data["username"]):
            continue
        user_avatar = save_avatar(f"{user_data['first']} {user_data['last']}")
        user = add_user(
            email=user_data["email"],
            password=user_data["password"],
            username=user_data["username"],
            role="seller",
            avatar=user_avatar,
        )
        if not user:
            continue
        if store_pool:
            store_name = store_pool.pop()
        else:
            store_name = f"{random.choice(STORES)} #{user.id}"
        store_avatar = save_avatar(store_name, is_store=True)
        seller = add_seller(
            uid=user.id,
            store_name=store_name,
            avatar=store_avatar,
            status="active",
        )
        if seller:
            sellers.append(seller)
    return sellers


def create_customers(count: int) -> list:
    users = []
    for i in range(count):
        user_data = random_user_data(2000 + i, role="customer")
        if get_user_by_email(user_data["email"]) or get_user_by_username(user_data["username"]):
            continue
        avatar = save_avatar(f"{user_data['first']} {user_data['last']}")
        user = add_user(
            email=user_data["email"],
            password=user_data["password"],
            username=user_data["username"],
            role="customer",
            avatar=avatar,
        )
        if user:
            users.append(user)
            # У части покупателей есть корзина с товарами (заполним позже).
    return users


def populate_products(catalog: list[dict], sellers: list, categories: dict[str, int], target_count: int) -> list:
    if not sellers:
        print("[!] Нет продавцов — товары добавить нельзя")
        return []

    existing_titles = {product.title.lower() for product in get_products()}
    created = []
    items = list(catalog)

    candidates = []
    seen_titles = set(existing_titles)
    for item in items:
        if len(candidates) >= target_count:
            break
        title = str(item["title"]).strip()
        if not title or title.lower() in seen_titles:
            continue
        seen_titles.add(title.lower())
        category_name = item.get("category") or guess_category(title, item.get("description", ""))
        candidates.append((item, title, category_name))

    # Скачиваем изображения из интернета параллельно.
    def _prepare_images(entry):
        item, title, category_name = entry
        query = item.get("search_query") or english_search_query(title, category_name)
        return save_product_images(item.get("images") or [], title, category_name, query=query)

    if candidates:
        with ThreadPoolExecutor(max_workers=8) as executor:
            images_list = list(executor.map(_prepare_images, candidates))
    else:
        images_list = []

    for (item, title, category_name), images in zip(candidates, images_list):
        if category_name not in categories:
            if category_name not in {c.name for c in get_categories()}:
                created_cat = add_category(category_name)
                if created_cat:
                    categories[category_name] = created_cat.id
            else:
                # Обновляем локальный словарь.
                categories.update({c.name: c.id for c in get_categories()})
        category_id = categories.get(category_name)
        seller = random.choice(sellers)
        description = item.get("description") or (
            f"{title}. Качественный товар по доступной цене. "
            "Быстрая доставка и гарантия от продавца."
        )
        if len(description) < 60:
            description = description + " Отличный выбор для повседневного использования."
        price = float(item["price"])
        stock = random.randint(8, 150)
        product = add_product(
            seller_id=seller.id,
            title=title,
            description=description,
            price=price,
            stock=stock,
            images=images,
            status="active",
            category_id=category_id,
        )
        if product:
            created.append(product)
            existing_titles.add(title.lower())
    return created


def create_orders_and_reviews(users: list, products: list, orders_count: int, reviews_count: int):
    if not users or not products:
        return
    delivered_orders = []
    statuses = ["created", "sent", "delivered", "delivered", "delivered"]
    for _ in range(orders_count):
        user = random.choice(users)
        product = random.choice(products)
        quantity = random.choices([1, 2, 3], weights=[75, 20, 5])[0]
        city = random.choice(CITIES)
        address = f"г. {city}, ул. {random.choice(['Ленина', 'Мира', 'Садовая', 'Гагарина', 'Пушкина'])}, д. {random.randint(1, 120)}, кв. {random.randint(1, 300)}"
        order = add_order(user.id, address, product.id, quantity)
        if not order:
            continue
        status = random.choice(statuses)
        if status != "created":
            update_order_status(order.id, status)
        if status == "delivered":
            delivered_orders.append((order, user, product))

    # Отзывы: в основном от пользователей с доставленными заказами,
    # плюс немного случайных, чтобы покрыть больше товаров.
    seen_pairs: set[tuple[int, int]] = set()
    reviews_created = 0
    sources = list(delivered_orders)
    random.shuffle(sources)
    for order, user, product in sources:
        if reviews_created >= reviews_count:
            break
        if random.random() > 0.62:
            continue
        pair = (product.id, user.id)
        if pair in seen_pairs:
            continue
        rating = random.choices([5, 4, 3, 2, 1], weights=[46, 29, 13, 7, 5])[0]
        comment = random.choice(REVIEW_COMMENTS[rating])
        review = add_review(product.id, product.seller_id, user.id, rating, comment)
        if review:
            seen_pairs.add(pair)
            reviews_created += 1

    attempts = 0
    while reviews_created < reviews_count and attempts < reviews_count * 4:
        attempts += 1
        user = random.choice(users)
        product = random.choice(products)
        pair = (product.id, user.id)
        if pair in seen_pairs:
            continue
        rating = random.choices([5, 4, 3, 2, 1], weights=[42, 30, 15, 8, 5])[0]
        comment = random.choice(REVIEW_COMMENTS[rating])
        review = add_review(product.id, product.seller_id, user.id, rating, comment)
        if review:
            seen_pairs.add(pair)
            reviews_created += 1
    return reviews_created


def create_carts(users: list, products: list, carts_count: int):
    if not users or not products:
        return
    for user in random.sample(users, min(carts_count, len(users))):
        for _ in range(random.randint(1, 3)):
            product = random.choice(products)
            if product.stock <= 0:
                continue
            add_cart_item(user.id, product.id, random.randint(1, 3))


def ensure_admin():
    password_hash = hash_password("testtest")
    admin = get_user_by_username("admin") or get_user_by_email("admin@shopium.local")
    admin_avatar = save_avatar("Administrator")
    if admin:
        update_user(
            admin.id,
            email="admin@shopium.local",
            password=password_hash,
            username="admin",
            role="admin",
            avatar=admin_avatar,
        )
        return admin.id
    created = add_user(
        email="admin@shopium.local",
        password=password_hash,
        username="admin",
        role="admin",
        avatar=admin_avatar,
    )
    return created.id if created else None


def main():
    parser = argparse.ArgumentParser(description="Генератор данных Shopium")
    parser.add_argument("--users", type=int, default=50, help="Количество покупателей")
    parser.add_argument("--sellers", type=int, default=10, help="Количество продавцов")
    parser.add_argument("--products", type=int, default=60, help="Количество товаров")
    parser.add_argument("--orders", type=int, default=180, help="Количество заказов")
    parser.add_argument("--reviews", type=int, default=250, help="Количество отзывов")
    parser.add_argument("--carts", type=int, default=25, help="Количество корзин")
    args = parser.parse_args()

    print("[1/7] Категории...")
    categories = ensure_categories()

    print("[2/7] Каталог товаров...")
    catalog = build_fallback_catalog(args.products)
    print(f"[i] товаров в каталоге: {len(catalog)}")

    print("[3/7] Продавцы...")
    sellers = create_sellers(args.sellers)
    # Если продавцов уже достаточно в БД — используем существующих.
    if not sellers:
        sellers = get_sellers()
    print(f"[i] продавцов доступно: {len(sellers)}")

    print("[4/7] Товары и загрузка изображений из интернета...")
    products = populate_products(catalog, sellers, categories, args.products)
    print(f"[i] добавлено товаров: {len(products)}")
    if not products:
        # Для заказов/отзывов можно использовать уже существующие товары.
        products = get_products(status="active")

    print("[5/7] Покупатели...")
    users = create_customers(args.users)
    print(f"[i] добавлено покупателей: {len(users)}")

    print("[6/7] Заказы, отзывы, корзины...")
    reviews = create_orders_and_reviews(users, products, args.orders, args.reviews)
    create_carts(users, products, args.carts)
    print(f"[i] отзывов создано: {reviews or 0}")

    print("[7/7] Администратор admin / testtest...")
    admin_id = ensure_admin()
    print(f"[i] admin id: {admin_id}")

    print("Готово.")


if __name__ == "__main__":
    main()
