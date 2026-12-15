from sqlalchemy import create_engine, func
from sqlalchemy.orm import sessionmaker, selectinload
from sqlalchemy import or_, and_, desc, case
from .forms import *
import re
engine = create_engine(
    "sqlite:///database.db",
    pool_size=10,
    max_overflow=20,
    pool_timeout=60,
    pool_recycle=3600,
)

DataBase.metadata.create_all(engine)

SESSION = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def as_utc(dt):
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


# =========================
# Пользователи (User)
# =========================

def add_user(email, password, username, role="customer"):
    session = SESSION()
    try:
        if session.query(User).filter_by(email=email).first():
            return False
        if session.query(User).filter_by(username=username).first():
            return False
        user = User(email=email, password=password, username=username, role=role)
        session.add(user)
        session.commit()
        session.refresh(user)
        session.expunge(user)
        return user
    except Exception:
        session.rollback()
        return False
    finally:
        session.close()


def get_user(user_id):
    session = SESSION()
    try:
        user = session.query(User).options(
            selectinload(User.cart).selectinload(Cart.items),
            selectinload(User.seller),
            selectinload(User.orders).selectinload(Order.items)
        ).filter_by(id=user_id).first()
        if not user:
            return False
        session.expunge(user)
        return user
    except Exception:
        return False
    finally:
        session.close()


def get_user_by_email(email):
    session = SESSION()
    try:
        user = session.query(User).filter_by(email=email).first()
        if not user:
            return False
        session.expunge(user)
        return user
    except Exception:
        return False
    finally:
        session.close()


def get_user_by_username(username):
    session = SESSION()
    try:
        user = session.query(User).filter_by(username=username).first()
        if not user:
            return False
        session.expunge(user)
        return user
    except Exception:
        return False
    finally:
        session.close()


def get_user_by_identifier(identifier: str):
    session = SESSION()
    try:
        ident = (identifier or "").strip()
        if not ident:
            return None
        return session.query(User).filter(or_(User.email == ident.lower(),User.username == ident)).first()
    except:
        return False

def get_users(limit=-1, offset=0):
    session = SESSION()
    try:
        query = session.query(User).order_by(User.create.desc())
        if limit > 0:
            query = query.limit(limit)
        if offset > 0:
            query = query.offset(offset)
        users = query.all()
        for u in users:
            session.expunge(u)
        return users
    except Exception:
        return []
    finally:
        session.close()


def update_user(user_id, email=None, password=None, username=None, role=None):
    session = SESSION()
    try:
        user = session.query(User).filter_by(id=user_id).first()
        if not user:
            return False
        if email is not None:
            user.email = email
        if password is not None:
            user.password = password
        if username is not None:
            user.username = username
        if role is not None:
            user.role = role
        session.commit()
        return True
    except Exception:
        session.rollback()
        return False
    finally:
        session.close()


def remove_user(user_id):
    session = SESSION()
    try:
        user = session.query(User).filter_by(id=user_id).first()
        if not user:
            return False
        session.delete(user)
        session.commit()
        return True
    except Exception:
        session.rollback()
        return False
    finally:
        session.close()


# =========================
# Продавцы (Seller)
# =========================

def add_seller(uid, store_name, status="pending"):
    session = SESSION()
    try:
        if session.query(Seller).filter_by(uid=uid).first():
            return False
        seller = Seller(uid=uid, store_name=store_name, status=status)
        session.add(seller)
        session.commit()
        session.refresh(seller)
        session.expunge(seller)
        return seller
    except Exception:
        session.rollback()
        return False
    finally:
        session.close()


def get_seller(seller_id):
    session = SESSION()
    try:
        seller = session.query(Seller).filter_by(id=seller_id).first()
        if not seller:
            return False
        session.expunge(seller)
        return seller
    except Exception:
        return False
    finally:
        session.close()


def get_seller_by_user(uid):
    session = SESSION()
    try:
        seller = session.query(Seller).filter_by(uid=uid).first()
        if not seller:
            return False
        session.expunge(seller)
        return seller
    except Exception:
        return False
    finally:
        session.close()


def get_sellers(limit=-1, offset=0):
    session = SESSION()
    try:
        query = session.query(Seller).order_by(Seller.create.desc())
        if limit > 0:
            query = query.limit(limit)
        if offset > 0:
            query = query.offset(offset)
        sellers = query.all()
        for s in sellers:
            session.expunge(s)
        return sellers
    except Exception:
        return []
    finally:
        session.close()


def update_seller(seller_id, store_name=None, status=None):
    session = SESSION()
    try:
        seller = session.query(Seller).filter_by(id=seller_id).first()
        if not seller:
            return False
        if store_name is not None:
            seller.store_name = store_name
        if status is not None:
            seller.status = status
        session.commit()
        return True
    except Exception:
        session.rollback()
        return False
    finally:
        session.close()


def remove_seller(seller_id):
    session = SESSION()
    try:
        seller = session.query(Seller).filter_by(id=seller_id).first()
        if not seller:
            return False
        session.delete(seller)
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

def add_product(seller_id, title, description="", price=0.0, stock=0, image=None, status="draft"):
    session = SESSION()
    try:
        seller = session.query(Seller).filter_by(id=seller_id).first()
        if not seller:
            return False
        product = Product(
            seller_id=seller_id,
            title=title,
            description=description,
            price=price,
            stock=stock,
            image=image,
            status=status,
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
        ).filter_by(id=product_id).first()
        if not product:
            return False
        session.expunge(product)
        return product
    except Exception:
        return False
    finally:
        session.close()


def get_products(seller_id=None, status=None, limit=-1, offset=0):
    session = SESSION()
    try:
        query = session.query(Product).options(selectinload(Product.seller))
        if seller_id is not None:
            query = query.filter(Product.seller_id == seller_id)
        if status is not None:
            query = query.filter(Product.status == status)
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


def search_products(prompt: str, status="active", limit: int = -1, offset: int = 0):
    session = SESSION()
    try:
        base_options = (selectinload(Product.seller),)

        if not prompt or not prompt.strip():
            query = session.query(Product).options(*base_options)
            if status is not None:
                query = query.filter(Product.status == status)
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
        id_match = re.match(r'^[#№]\s*(\d+)$', cleaned_prompt)
        if id_match:
            product_id = int(id_match.group(1))
            query = session.query(Product).options(*base_options).filter(
                Product.id == product_id
            )
            if status is not None:
                query = query.filter(Product.status == status)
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
                   image=None, status=None, seller_id=None):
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
        if image is not None:
            product.image = image
        if status is not None:
            product.status = status
        if seller_id is not None:
            product.seller_id = seller_id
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


# =========================
# Корзина (Cart / CartItem)
# =========================

def get_or_create_cart(uid):
    session = SESSION()
    try:
        cart = session.query(Cart).options(selectinload(Cart.items)).filter_by(uid=uid).first()
        if not cart:
            cart = Cart(uid=uid)
            session.add(cart)
            session.commit()
            session.refresh(cart)
        session.expunge(cart)
        return cart
    except Exception:
        session.rollback()
        return False
    finally:
        session.close()


def get_cart(uid):
    session = SESSION()
    try:
        cart = session.query(Cart).options(
            selectinload(Cart.items).selectinload(CartItem.__mapper__.relationships['product'].mapper.class_)
            if False else selectinload(Cart.items),
        ).filter_by(uid=uid).first()
        if not cart:
            return False
        session.expunge(cart)
        return cart
    except Exception:
        return False
    finally:
        session.close()


def add_cart_item(uid, product_id, quantity=1):
    session = SESSION()
    try:
        product = session.query(Product).filter_by(id=product_id).first()
        if not product:
            return False

        cart = session.query(Cart).filter_by(uid=uid).first()
        if not cart:
            cart = Cart(uid=uid)
            session.add(cart)
            session.flush()

        item = session.query(CartItem).filter_by(cart_id=cart.id, product_id=product_id).first()
        if item:
            item.quantity += quantity
        else:
            item = CartItem(cart_id=cart.id, product_id=product_id, quantity=quantity)
            session.add(item)

        session.commit()
        return True
    except Exception:
        session.rollback()
        return False
    finally:
        session.close()


def update_cart_item(item_id, quantity):
    session = SESSION()
    try:
        item = session.query(CartItem).filter_by(id=item_id).first()
        if not item:
            return False
        if quantity <= 0:
            session.delete(item)
        else:
            item.quantity = quantity
        session.commit()
        return True
    except Exception:
        session.rollback()
        return False
    finally:
        session.close()


def remove_cart_item(item_id):
    session = SESSION()
    try:
        item = session.query(CartItem).filter_by(id=item_id).first()
        if not item:
            return False
        session.delete(item)
        session.commit()
        return True
    except Exception:
        session.rollback()
        return False
    finally:
        session.close()


def clear_cart(uid):
    session = SESSION()
    try:
        cart = session.query(Cart).filter_by(uid=uid).first()
        if not cart:
            return False
        session.query(CartItem).filter(CartItem.cart_id == cart.id).delete()
        session.commit()
        return True
    except Exception:
        session.rollback()
        return False
    finally:
        session.close()


# =========================
# Заказы (Order / OrderItem)
# =========================

def add_order(uid, items):
    """items = [{"product_id": int, "quantity": int}, ...]"""
    session = SESSION()
    try:
        if not items:
            return False

        total = 0.0
        order_items = []

        for it in items:
            product = session.query(Product).filter_by(id=it["product_id"]).first()
            if not product:
                session.rollback()
                return False
            qty = int(it.get("quantity", 1))
            if qty <= 0:
                session.rollback()
                return False
            price = float(product.price)
            total += price * qty
            order_items.append({
                "product_id": product.id,
                "quantity": qty,
                "price": price,
            })

        order = Order(uid=uid, status="created", total=total)
        session.add(order)
        session.flush()

        for oi in order_items:
            session.add(OrderItem(
                order_id=order.id,
                product_id=oi["product_id"],
                quantity=oi["quantity"],
                price=oi["price"],
            ))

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
        order = session.query(Order).options(
            selectinload(Order.items),
        ).filter_by(id=order_id).first()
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
        query = session.query(Order).options(selectinload(Order.items))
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
        if not order: return False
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

def add_review(product_id, uid, rating=5, comment=""):
    session = SESSION()
    try:
        product = session.query(Product).filter_by(id=product_id).first()
        if not product:
            return False
        if rating < 1 or rating > 5:
            return False
        review = Review(product_id=product_id, uid=uid, rating=rating, comment=comment)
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


def get_reviews(product_id=None, uid=None, limit=-1, offset=0):
    session = SESSION()
    try:
        query = session.query(Review).order_by(Review.create.desc())
        if product_id is not None:
            query = query.filter(Review.product_id == product_id)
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

# =========================
# API ключи
# =========================

def add_apikey(user_id, name, permissions, max_requests):
    session = SESSION()
    try:
        apikey = ApiKey(uid=user_id, name=name, permissions=permissions, maxRequests=max_requests)
        session.add(apikey)
        session.commit()
        return apikey
    except Exception:
        session.rollback()
        return False
    finally:
        session.close()

def get_apiKeys():
    session = SESSION()
    try:
        return session.query(ApiKey).all()
    finally:
        session.close()

def get_apikey(apikey):
    session = SESSION()
    try:
        return session.query(ApiKey).filter(ApiKey.key == apikey).first()
    finally:
        session.close()

def last_apikey():
    session = SESSION()
    try:
        apikey = session.query(ApiKey).order_by(ApiKey.key.desc()).first()
        return apikey
    except:
        return False
    finally:
        session.close()

def reset_apikey(apikey):
    session = SESSION()
    try:
        apikey = session.query(ApiKey).filter_by(key=apikey).first()
        if not apikey: return False
        apikey.requests = 0
        apikey.lastReset = datetime.now(timezone.utc)
        session.commit()
        return True
    except:
        session.rollback()
        return False
    finally:
        session.close()

def add_request(apikey):
    session = SESSION()
    try:
        apikey = session.query(ApiKey).filter_by(key=apikey).first()
        if not apikey: return False
        apikey.requests += 1
        session.commit()
        return True
    except:
        session.rollback()
        return False
    finally:
        session.close()

def update_apikey(apikey, user_id=None, name=None, permissions=None, max_requests=None, requests=None):
    session = SESSION()
    try:
        apikey = session.query(ApiKey).filter_by(key=apikey).first()
        if not apikey: return False
        if user_id: apikey.uid = user_id
        if name is not None: apikey.name = name
        if permissions is not None: apikey.permissions = permissions
        if requests is not None: apikey.requests = requests
        if max_requests is not None: apikey.maxRequests = max_requests

        session.commit()
        return True
    except:
        session.rollback()
        return False
    finally:
        session.close()

def remove_apikey(apikey):
    session = SESSION()
    try:
        apikey = session.query(ApiKey).filter(ApiKey.key == apikey).first()
        if not apikey: return False
        session.delete(apikey)
        session.commit()
        return apikey
    except:
        session.rollback()
        return False
    finally:
        session.close()