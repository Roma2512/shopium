import re
from os.path import exists
from select import select
from sqlalchemy import and_, case, desc, func, or_, String
from sqlalchemy.orm import selectinload
from .forms import *
from .base import *


# =========================
# Категории (Category)
# =========================

def add_category(name):
    session = SESSION()
    try:
        category = Category(name=name)
        session.add(category)
        session.commit()
        session.refresh(category)
        session.expunge(category)
        return category
    except Exception:
        session.rollback()
        return False
    finally:
        session.close()


def get_category(category_id):
    session = SESSION()
    try:
        category = session.query(Category).filter_by(id=category_id).first()
        if not category:
            return False
        session.expunge(category)
        return category
    except Exception:
        return False
    finally:
        session.close()


def get_categories(limit=-1, offset=0):
    session = SESSION()
    try:
        query = session.query(Category)
        query = query.order_by(Category.id.asc())
        if limit > 0:
            query = query.limit(limit)
        if offset > 0:
            query = query.offset(offset)
        categories = query.all()
        for c in categories:
            session.expunge(c)
        return categories
    except Exception:
        return []
    finally:
        session.close()


def search_categories(prompt: str = "", limit=-1, offset=0):
    session = SESSION()
    try:
        query = session.query(Category)
        if prompt and prompt.strip():
            pattern = f"%{prompt.strip().lower()}%"
            query = query.filter(func.lower(Category.name).like(pattern))
        query = query.order_by(Category.id.asc())
        if limit > 0:
            query = query.limit(limit)
        if offset > 0:
            query = query.offset(offset)
        categories = query.all()
        for c in categories:
            session.expunge(c)
        return categories
    except Exception:
        return []
    finally:
        session.close()


def update_category(category_id, name=None):
    session = SESSION()
    try:
        category = session.query(Category).filter_by(id=category_id).first()
        if not category:
            return False
        if name is not None:
            category.name = name
        session.commit()
        return True
    except Exception:
        session.rollback()
        return False
    finally:
        session.close()


def remove_category(category_id):
    session = SESSION()
    try:
        category = session.query(Category).filter_by(id=category_id).first()
        if not category:
            return False
        session.query(Product).filter(Product.category_id == category_id).update(
            {Product.category_id: None},
            synchronize_session=False
        )
        session.delete(category)
        session.commit()
        return True
    except Exception:
        session.rollback()
        return False
    finally:
        session.close()


# =========================
# Товары (Product)
# =========================

def add_product(seller_id, title, description="", price=0.0, stock=0,
                images=None, status="draft", category_id=None):
    session = SESSION()
    try:
        seller = session.query(Seller).filter_by(id=seller_id).first()
        if not seller:
            return False

        if images is None:
            images = []

        product = Product(
            seller_id=seller_id,
            title=title,
            description=description,
            price=price,
            stock=stock,
            images=images,
            status=status,
            category_id=category_id,
        )
        session.add(product)
        session.commit()
        session.refresh(product)
        session.expunge(product)
        return product
    except Exception:
        session.rollback()
        return False
    finally:
        session.close()


def get_product(product_id):
    session = SESSION()
    try:
        product = session.query(Product).options(
            selectinload(Product.seller),
            selectinload(Product.category),
        ).filter_by(id=product_id).first()
        if not product:
            return False
        session.expunge(product)
        return product
    except Exception:
        return False
    finally:
        session.close()


def get_products(seller_id=None, status=None, category_id=None,
                 limit=-1, offset=0):
    session = SESSION()
    try:
        query = session.query(Product).options(selectinload(Product.seller))
        if seller_id is not None:
            query = query.filter(Product.seller_id == seller_id)
        if status is not None:
            query = query.filter(Product.status == status)
        if category_id is not None:
            query = query.filter(Product.category_id == category_id)

        query = query.order_by(Product.create.desc())

        if limit > 0:
            query = query.limit(limit)
        if offset > 0:
            query = query.offset(offset)

        products = query.all()
        for p in products:
            session.expunge(p)
        return products
    except Exception:
        return []
    finally:
        session.close()


def search_products(prompt: str, status=None, seller_id=None, limit: int = -1, offset: int = 0, category=None):
    session = SESSION()
    try:
        base_options = (selectinload(Product.seller),)

        def apply_category_filter(query):
            if category is None:
                return query
            if isinstance(category, bool):
                return query
            if isinstance(category, int):
                return query.filter(Product.category_id == category)
            raw = str(category).strip()
            if not raw:
                return query
            if raw.lstrip('-').isdigit():
                return query.filter(Product.category_id == int(raw))
            category_ids = session.query(Category.id).filter(func.lower(Category.name) == raw.lower())
            return query.filter(Product.category_id.in_(category_ids))

        if not prompt or not prompt.strip():
            query = session.query(Product).options(*base_options)
            if status is not None:
                query = query.filter(Product.status == status)
            if seller_id is not None:
                query = query.filter(Product.seller_id == seller_id)
            query = apply_category_filter(query)
            if limit > 0:
                query = query.limit(limit)
            if offset > 0:
                query = query.offset(offset)
            products = query.all()
            for p in products:
                session.expunge(p)
            return products

        cleaned_prompt = prompt.strip()

        # поиск по ID: "#5" или "№5"
        id_match = re.match(r"^[#№]\s*(\d+)$", cleaned_prompt)
        if id_match:
            product_id = int(id_match.group(1))
            query = session.query(Product).options(*base_options).filter(
                Product.id == product_id
            )
            if status is not None:
                query = query.filter(Product.status == status)
            if seller_id is not None:
                query = query.filter(Product.seller_id == seller_id)
            query = apply_category_filter(query)
            product = query.first()
            if product:
                session.expunge(product)
                return [product]
            return []

        keywords = [kw.strip().lower() for kw in cleaned_prompt.split() if kw.strip()]

        conditions = []
        score_parts = []

        for keyword in keywords:
            pattern = f"%{keyword}%"
            cond = or_(
                func.lower(Product.title).like(pattern),
                func.lower(Product.description).like(pattern),
            )
            conditions.append(cond)
            score_parts.append(case((func.lower(Product.title).like(pattern), 10), else_=0))
            score_parts.append(case((func.lower(Product.description).like(pattern), 3), else_=0))

        final_filter = and_(*conditions) if conditions else True
        relevance = sum(score_parts)

        query = session.query(
            Product,
            relevance.label("relevance_score"),
        ).filter(final_filter)

        if status is not None:
            query = query.filter(Product.status == status)

        if seller_id is not None:
            query = query.filter(Product.seller_id == seller_id)

        query = apply_category_filter(query)
        query = query.options(*base_options)
        query = query.order_by(desc("relevance_score"))

        if limit > 0:
            query = query.limit(limit)
        if offset > 0:
            query = query.offset(offset)

        results = query.all()

        products = []
        for product, _score in results:
            session.expunge(product)
            products.append(product)
        return products
    except Exception:
        return []
    finally:
        session.close()


def update_product(product_id, title=None, description=None, price=None, stock=None,
                   images=None, status=None, seller_id=None, category_id=None):
    session = SESSION()
    try:
        product = session.query(Product).filter_by(id=product_id).first()
        if not product:
            return False

        if title is not None:
            product.title = title
        if description is not None:
            product.description = description
        if price is not None:
            product.price = price
        if stock is not None:
            product.stock = stock
        if images is not None:
            product.images = images
        if status is not None:
            product.status = status
        if seller_id is not None:
            product.seller_id = seller_id
        if category_id is not None:
            product.category_id = category_id

        session.commit()
        return True
    except Exception:
        session.rollback()
        return False
    finally:
        session.close()


def remove_product(product_id):
    session = SESSION()
    try:
        product = session.query(Product).filter_by(id=product_id).first()
        if not product:
            return False
        session.delete(product)
        session.commit()
        return True
    except Exception:
        session.rollback()
        return False
    finally:
        session.close()


def last_product(seller_id=None):
    session = SESSION()
    try:
        query = session.query(Product).options(selectinload(Product.seller))
        if seller_id is not None:
            query = query.filter(Product.seller_id == seller_id)
        product = query.order_by(Product.id.desc()).first()
        if not product:
            return False
        session.expunge(product)
        return product
    except Exception:
        return False
    finally:
        session.close()


def find_product_image(image: str, product_id=None):
    if not image:
        return []

    session = SESSION()
    try:
        # json_each через SQLAlchemy: разворачиваем JSON-массив в таблицу
        json_each = func.json_each(Product.images).table_valued("value")

        query = session.query(Product).filter(
            exists(
                select([1]).select_from(json_each).where(json_each.c.value == image)
            )
        )

        if product_id is not None:
            query = query.filter(Product.id != product_id)

        products = query.all()
        for p in products:
            session.expunge(p)
        return products
    except Exception:
        return []
    finally:
        session.close()


# =========================
# Заказы (Order) - Исправлено под новую структуру forms.py
# =========================

def add_order(uid, address, product_id, quantity):
    session = SESSION()
    try:
        # Проверяем существование товара
        product = session.query(Product).filter_by(id=product_id).first()
        if not product and product.status == "active":
            return False

        quantity = int(quantity)
        if quantity <= 0:
            return False

        # Проверка наличия товара на складе
        if product.stock < quantity:
            return False

        price = float(product.price)
        total = price * quantity

        # Создаем заказ, заполняя поля непосредственно в таблице Order
        order = Order(
            uid=uid,
            status="created",
            address=address,
            product_id=product.id,  # Внимание: в forms.py product_id ссылается на sellers.id
            seller_id=product.seller_id,
            quantity=quantity,
            price=total
        )

        session.add(order)

        # Уменьшаем количество товара на складе
        product.stock -= quantity

        session.commit()
        session.refresh(order)
        session.expunge(order)
        return order
    except Exception:
        session.rollback()
        return False
    finally:
        session.close()


def get_order(order_id):
    session = SESSION()
    try:
        order = session.query(Order).filter_by(id=order_id).first()
        if not order:
            return False
        session.expunge(order)
        return order
    except Exception:
        return False
    finally:
        session.close()


def get_orders(uid=None, status=None, limit=-1, offset=0):
    session = SESSION()
    try:
        # Убрали selectinload(Order.items)
        query = session.query(Order)
        if uid is not None:
            query = query.filter(Order.uid == uid)
        if status is not None:
            query = query.filter(Order.status == status)

        query = query.order_by(Order.create.desc())

        if limit > 0:
            query = query.limit(limit)
        if offset > 0:
            query = query.offset(offset)

        orders = query.all()
        for o in orders:
            session.expunge(o)
        return orders
    except Exception:
        return []
    finally:
        session.close()


def search_order(prompt: str, user_id=None, status=None, seller_id=None, product_id=None, limit: int = -1, offset: int = 0):
    session = SESSION()
    try:
        if not prompt or not prompt.strip():
            query = session.query(Order)
            if status is not None:
                query = query.filter(Order.status == status)
            if user_id is not None:
                query = query.filter(Order.uid == user_id)
            if seller_id is not None:
                query = query.filter(Order.seller_id == seller_id)
            if product_id is not None:
                query = query.filter(Order.product_id == product_id)

            if limit > 0:
                query = query.limit(limit)
            if offset > 0:
                query = query.offset(offset)
            orders = query.all()
            for o in orders:
                session.expunge(o)
            return orders

        cleaned_prompt = prompt.strip()

        id_match = re.match(r"^[#№]\s*(\d+)$", cleaned_prompt)
        if id_match:
            order_id = int(id_match.group(1))
            query = session.query(Order).filter(
                Order.id == order_id
            )
            if status is not None:
                query = query.filter(Order.status == status)
            if seller_id is not None:
                query = query.filter(Order.seller_id == seller_id)
            if product_id is not None:
                query = query.filter(Order.product_id == product_id)

            order = query.first()
            if order:
                session.expunge(order)
                return [order]
            return []

        keywords = [kw.strip().lower() for kw in cleaned_prompt.split() if kw.strip()]

        conditions = []
        score_parts = []

        for keyword in keywords:
            pattern = f"%{keyword}%"
            # Ищем по адресу или статусу
            cond = or_(
                func.lower(Order.address).like(pattern),
                func.lower(Order.status).like(pattern),
            )
            conditions.append(cond)
            score_parts.append(case((func.lower(Order.address).like(pattern), 10), else_=0))
            score_parts.append(case((func.lower(Order.status).like(pattern), 3), else_=0))

        final_filter = and_(*conditions) if conditions else True
        relevance = sum(score_parts)

        query = session.query(
            Order,
            relevance.label("relevance_score"),
        ).filter(final_filter)

        if status is not None:
            query = query.filter(Order.status == status)
        if seller_id is not None:
            query = query.filter(Order.seller_id == seller_id)
        if product_id is not None:
            query = query.filter(Order.product_id == product_id)

        query = query.order_by(desc("relevance_score"))

        if limit > 0:
            query = query.limit(limit)
        if offset > 0:
            query = query.offset(offset)

        results = query.all()

        orders = []
        for order, _score in results:
            session.expunge(order)
            orders.append(order)
        return orders
    except Exception:
        return []
    finally:
        session.close()


def update_order_status(order_id, status):
    session = SESSION()
    try:
        order = session.query(Order).filter_by(id=order_id).first()
        if not order:
            return False
        order.status = status
        session.commit()
        return True
    except Exception:
        session.rollback()
        return False
    finally:
        session.close()


def remove_order(order_id):
    session = SESSION()
    try:
        order = session.query(Order).filter_by(id=order_id).first()
        if not order:
            return False
        session.delete(order)
        session.commit()
        return True
    except Exception:
        session.rollback()
        return False
    finally:
        session.close()


# =========================
# Отзывы (Review)
# =========================

def add_review(product_id, seller_id, uid, rating=5, comment=""):
    session = SESSION()
    try:
        product = session.query(Product).filter_by(id=product_id).first()
        if not product:
            return False
        if rating < 1 or rating > 5:
            return False

        review = Review(
            product_id=product_id,
            seller_id=seller_id,
            uid=uid,
            rating=rating,
            comment=comment
        )
        session.add(review)
        session.commit()
        session.refresh(review)
        session.expunge(review)
        return review
    except Exception:
        session.rollback()
        return False
    finally:
        session.close()


def get_review(review_id):
    session = SESSION()
    try:
        review = session.query(Review).filter_by(id=review_id).first()
        if not review:
            return False
        session.expunge(review)
        return review
    except Exception:
        return False
    finally:
        session.close()


def get_reviews(product_id=None, seller_id=None, uid=None, limit=-1, offset=0):
    session = SESSION()
    try:
        query = session.query(Review).order_by(Review.create.desc())
        if product_id is not None:
            query = query.filter(Review.product_id == product_id)
        if seller_id is not None:
            query = query.filter(Review.seller_id == seller_id)
        if uid is not None:
            query = query.filter(Review.uid == uid)
        if limit > 0:
            query = query.limit(limit)
        if offset > 0:
            query = query.offset(offset)
        reviews = query.all()
        for r in reviews:
            session.expunge(r)
        return reviews
    except Exception:
        return []
    finally:
        session.close()


def search_review(prompt: str, product_id=None, seller_id=None, user_id=None,
                  rating: int = None,
                  limit: int = -1, offset: int = 0):
    session = SESSION()
    try:
        if not prompt or not prompt.strip():
            query = session.query(Review)
            if product_id is not None:
                query = query.filter(Review.product_id == product_id)
            if seller_id is not None:
                query = query.filter(Review.seller_id == seller_id)
            if user_id is not None:
                query = query.filter(Review.uid == user_id)
            if rating is not None:
                query = query.filter(Review.rating == rating)
            if limit > 0:
                query = query.limit(limit)
            if offset > 0:
                query = query.offset(offset)
            reviews = query.all()
            for r in reviews:
                session.expunge(r)
            return reviews

        cleaned_prompt = prompt.strip()

        # поиск по ID: "#5" или "№5"
        id_match = re.match(r"^[#№]\s*(\d+)$", cleaned_prompt)
        if id_match:
            review_id = int(id_match.group(1))
            query = session.query(Review).filter(Review.id == review_id)
            if product_id is not None:
                query = query.filter(Review.product_id == product_id)
            if seller_id is not None:
                query = query.filter(Review.seller_id == seller_id)
            if user_id is not None:
                query = query.filter(Review.uid == user_id)
            if rating is not None:
                query = query.filter(Review.rating == rating)
            review = query.first()
            if review:
                session.expunge(review)
                return [review]
            return []

        keywords = [kw.strip().lower() for kw in cleaned_prompt.split() if kw.strip()]

        conditions = []
        score_parts = []

        for keyword in keywords:
            pattern = f"%{keyword}%"
            cond = func.lower(Review.comment).like(pattern)
            conditions.append(cond)
            score_parts.append(case((func.lower(Review.comment).like(pattern), 10), else_=0))

        final_filter = and_(*conditions) if conditions else True
        relevance = sum(score_parts)

        query = session.query(
            Review,
            relevance.label("relevance_score"),
        ).filter(final_filter)

        if product_id is not None:
            query = query.filter(Review.product_id == product_id)
        if seller_id is not None:
            query = query.filter(Review.seller_id == seller_id)
        if user_id is not None:
            query = query.filter(Review.uid == user_id)
        if rating is not None:
            query = query.filter(Review.rating == rating)

        query = query.order_by(desc("relevance_score"))

        if limit > 0:
            query = query.limit(limit)
        if offset > 0:
            query = query.offset(offset)

        results = query.all()

        reviews = []
        for review, _score in results:
            session.expunge(review)
            reviews.append(review)
        return reviews
    except Exception:
        return []
    finally:
        session.close()


def update_review(review_id, rating=None, comment=None):
    session = SESSION()
    try:
        review = session.query(Review).filter_by(id=review_id).first()
        if not review:
            return False
        if rating is not None:
            if rating < 1 or rating > 5:
                return False
            review.rating = rating
        if comment is not None:
            review.comment = comment
        session.commit()
        return True
    except Exception:
        session.rollback()
        return False
    finally:
        session.close()


def remove_review(review_id):
    session = SESSION()
    try:
        review = session.query(Review).filter_by(id=review_id).first()
        if not review:
            return False
        session.delete(review)
        session.commit()
        return True
    except Exception:
        session.rollback()
        return False
    finally:
        session.close()


def get_average_rating(product_id=None, seller_id=None):
    session = SESSION()
    try:
        query = session.query(func.avg(Review.rating))
        if product_id is not None:
            query = query.filter(Review.product_id == product_id)
        if seller_id is not None:
            query = query.filter(Review.seller_id == seller_id)
        avg_rating = query.scalar()
        return float(avg_rating) if avg_rating is not None else 0.0
    except Exception:
        return 0.0
    finally:
        session.close()

def get_reviews_count(product_id=None, seller_id=None):
    session = SESSION()
    try:
        query = session.query(func.count(Review.id))
        if product_id is not None:
            query = query.filter(Review.product_id == product_id)
        if seller_id is not None:
            query = query.filter(Review.seller_id == seller_id)
        return int(query.scalar() or 0)
    except Exception:
        return 0
    finally:
        session.close()
