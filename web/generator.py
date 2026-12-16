# seed.py
# Генератор тестовых данных. Использует только функции из libs (users.py / products.py).

from libs import *

import random
import string


# ---------- пароли ----------

PASSWORD_ALL = hash_password("testtest")   # общий пароль для 2000 пользователей
PASSWORD_TEST = hash_password("test")      # пароль для трёх отдельных пользователей


# ---------- вспомогательное ----------

def _rand_suffix(n=6):
    return "".join(random.choices(string.ascii_lowercase + string.digits, k=n))


def _ensure_user(email, username, role, password_hash):
    user = get_user_by_email(email)
    if user:
        return user
    user = add_user(
        email=email,
        password=password_hash,
        username=username,
        role=role,
        avatar="",
    )
    if not user:
        raise RuntimeError(f"Не удалось создать пользователя {email}")
    return user


# ---------- пользователи ----------

def seed_users(n_sellers=500, n_admins=1, n_customers=1499):
    """Создаёт РОВНО 2000 пользователей (500 seller + 1 admin + 1499 customer).
       Все с паролем hash_password("testtest").
       Возвращает (customers, admins, seller_users)."""
    assert n_sellers + n_admins + n_customers == 2000, "Должно быть ровно 2000"

    seller_users = []
    for i in range(n_sellers):
        suffix = _rand_suffix()
        email = f"seller{i}_{suffix}@example.com"
        username = f"seller{i}_{suffix}"
        u = _ensure_user(email, username, "seller", PASSWORD_ALL)
        seller_users.append(u)

    admins = []
    for i in range(n_admins):
        suffix = _rand_suffix()
        email = f"admin{i}_{suffix}@example.com"
        username = f"admin{i}_{suffix}"
        a = _ensure_user(email, username, "admin", PASSWORD_ALL)
        admins.append(a)

    customers = []
    for i in range(n_customers):
        suffix = _rand_suffix()
        email = f"customer{i}_{suffix}@example.com"
        username = f"customer{i}_{suffix}"
        u = _ensure_user(email, username, "customer", PASSWORD_ALL)
        customers.append(u)

    return customers, admins, seller_users


def seed_special_users():
    """Создаёт ОТДЕЛЬНО (сверх 2000) трёх пользователей с паролем hash_password("test"):
       - 1 seller
       - 1 customer
       - 1 admin
       Возвращает dict."""
    seller = _ensure_user("special_seller@example.com", "special_seller", "seller", PASSWORD_TEST)
    customer = _ensure_user("special_customer@example.com", "special_customer", "customer", PASSWORD_TEST)
    admin = _ensure_user("special_admin@example.com", "special_admin", "admin", PASSWORD_TEST)
    return {"seller": seller, "customer": customer, "admin": admin}


# ---------- продавцы ----------

def seed_sellers(seller_users):
    """Создаёт по одному Seller на каждого seller-пользователя (500 штук).
       Все магазины активны. Возвращает список Seller."""
    sellers = []
    for i, u in enumerate(seller_users):
        seller = get_seller_by_user(u.id)
        if not seller:
            seller = add_seller(
                uid=u.id,
                store_name=f"Store_{i}_{_rand_suffix()}",
                avatar="",
                status="active",
            )
        if not seller:
            continue
        update_seller(seller.id, status="active")
        seller = get_seller_by_user(u.id)
        sellers.append(seller)
    return sellers


# ---------- категории ----------

def seed_categories():
    """Создаёт 12 категорий. Возвращает список Category."""
    names = [
        "Электроника",
        "Одежда",
        "Книги",
        "Дом и сад",
        "Спорт и отдых",
        "Игрушки",
        "Красота и здоровье",
        "Автотовары",
        "Продукты питания",
        "Мебель",
        "Канцелярия",
        "Зоотовары",
    ]
    for name in names:
        try:
            add_category(name)
        except Exception:
            pass
    return get_categories()


# ---------- товары ----------

def seed_products(sellers, categories, n_products=1000):
    """Создаёт 1000 товаров, распределённых по продавцам и категориям.
       Возвращает список Product."""
    created = []
    n_sellers = len(sellers)
    n_cats = len(categories)

    for i in range(n_products):
        seller = sellers[i % n_sellers]
        cat = categories[i % n_cats]
        status = "active" if random.random() < 0.9 else "draft"
        price = round(random.uniform(100.0, 100000.0), 2)
        stock = random.randint(0, 500)

        title = f"Товар #{i} {_rand_suffix(8)}"
        description = (
            f"Описание тестового товара #{i}. "
            f"Категория: {cat.name}. Продавец: {seller.store_name}. "
            f"Случайный текст: {_rand_suffix(20)}"
        )

        product = add_product(
            seller_id=seller.id,
            title=title,
            description=description,
            price=price,
            stock=stock,
            images=[],
            status=status,
            category_id=cat.id,
        )
        if product:
            created.append(product)

    return created


# ---------- отзывы ----------

def seed_reviews(customers, products):
    """Для каждого товара создаёт от 0 до 50 отзывов случайными customer.
       Возвращает общее количество созданных отзывов."""
    total = 0
    n_customers = len(customers)

    for idx, product in enumerate(products):
        n_reviews = random.randint(0, 50)
        seller_id = product.seller_id

        for _ in range(n_reviews):
            user = customers[random.randrange(n_customers)]
            rating = random.randint(1, 5)
            comment = f"Отзыв на товар {product.id}: {_rand_suffix(30)}"
            review = add_review(
                product_id=product.id,
                seller_id=seller_id,
                uid=user.id,
                rating=rating,
                comment=comment,
            )
            if review:
                total += 1

        if (idx + 1) % 50 == 0:
            print(f"  отзывы: обработано товаров {idx + 1}/{len(products)}, всего отзывов {total}")

    return total


# ---------- заказы ----------

def seed_orders(customers, products, n_orders=5000):
    """Создаёт 5000 заказов случайными customer.
       Возвращает список Order."""
    active_products = [p for p in products if p.status == "active"]
    if not active_products:
        active_products = products

    n_customers = len(customers)
    n_active = len(active_products)
    statuses = ["created", "sent", "delivered"]
    orders = []

    for i in range(n_orders):
        user = customers[random.randrange(n_customers)]
        n_items = random.randint(1, 5)
        items = []
        used = set()
        for _ in range(n_items):
            p = active_products[random.randrange(n_active)]
            if p.id in used:
                continue
            used.add(p.id)
            items.append({
                "product_id": p.id,
                "quantity": random.randint(1, 5),
            })

        if not items:
            continue

        address = f"г. Тестовый, ул. Примерная, д. {random.randint(1, 200)}, кв. {random.randint(1, 500)}"
        order = add_order(uid=user.id, address=address, items=items)
        if not order:
            continue

        status = random.choice(statuses)
        if status != "created":
            update_order_status(order.id, status)
        orders.append(order)

        if (i + 1) % 500 == 0:
            print(f"  заказы: {i + 1}/{n_orders}")

    return orders


# ---------- полный цикл ----------

def seed_all():
    random.seed(42)

    print("1/7 2000 пользователей (500 seller + 1 admin + 1499 customer), пароль hash('testtest')...")
    customers, admins, seller_users = seed_users(
        n_sellers=500, n_admins=1, n_customers=1499
    )
    print(f"  всего: {len(seller_users) + len(admins) + len(customers)} "
          f"(seller={len(seller_users)}, admin={len(admins)}, customer={len(customers)})")

    print("2/7 Отдельные 3 пользователя (seller/customer/admin), пароль hash('test')...")
    special = seed_special_users()
    print(f"  {special['seller'].email} / {special['customer'].email} / {special['admin'].email}")

    print("3/7 Продавцы (по одному на seller-пользователя)...")
    sellers = seed_sellers(seller_users)
    print(f"  продавцов: {len(sellers)}")

    print("4/7 Категории...")
    categories = seed_categories()
    print(f"  категорий: {len(categories)}")

    print("5/7 Товары...")
    products = seed_products(sellers, categories, n_products=1000)
    print(f"  товаров: {len(products)}")

    print("6/7 Заказы...")
    orders = seed_orders(customers, products, n_orders=5000)
    print(f"  заказов: {len(orders)}")

    print("7/7 Отзывы (0–50 на товар)...")
    total_reviews = seed_reviews(customers, products)
    print(f"  отзывов: {total_reviews}")

    print("\nГотово. Тестовые данные созданы:")
    print(f"  2000 пользователей (пароль hash('testtest')):")
    print(f"    - seller:   {len(seller_users)} (по одному на магазин)")
    print(f"    - admin:    {len(admins)}")
    print(f"    - customer: {len(customers)}")
    print(f"  3 отдельных пользователя (пароль hash('test')):")
    print(f"    - seller:   {special['seller'].email}")
    print(f"    - customer: {special['customer'].email}")
    print(f"    - admin:    {special['admin'].email}")
    print(f"  продавцов:  {len(sellers)}")
    print(f"  категорий:  {len(categories)}")
    print(f"  товаров:    {len(products)}")
    print(f"  заказов:    {len(orders)}")
    print(f"  отзывов:    {total_reviews}")

    return {
        "customers": customers,
        "admins": admins,
        "seller_users": seller_users,
        "special": special,
        "sellers": sellers,
        "categories": categories,
        "products": products,
        "orders": orders,
        "total_reviews": total_reviews,
    }


#if __name__ == "__main__":
    #seed_all()
"""add_user(
    "admin@gmail.com",
    hash_password("testtest"),
    "admin",
    "admin",
    ""
)"""
update_user(2004, role="admin")