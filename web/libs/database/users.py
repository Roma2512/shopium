import re

from sqlalchemy import and_, case, desc, func, or_
from sqlalchemy.orm import selectinload

from .forms import *
from .base import *


# =========================
# Пользователи (User)
# =========================

def add_user(email, password, username, role="customer", avatar=None):
    session = SESSION()
    try:
        if session.query(User).filter_by(email=email).first():
            return False
        if session.query(User).filter_by(username=username).first():
            return False
        user = User(email=email, password=password, username=username, avatar=avatar, role=role)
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
    #try:
    if True:
        user = session.query(User).options(
            selectinload(User.cart).selectinload(Cart.items),
            selectinload(User.seller),
            selectinload(User.orders),
        ).filter_by(id=user_id).first()
        if not user:
            return False
        session.expunge(user)
        return user
    #except Exception:
    #    return False
    #finally:
    #    session.close()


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
        return session.query(User).filter(
            or_(User.email == ident.lower(), User.username == ident)
        ).first()
    except Exception:
        return False
    finally:
        session.close()


def get_users(limit=-1, offset=0):
    session = SESSION()
    try:
        query = session.query(User).order_by(User.create.desc())  # <-- поле формы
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


def search_user(prompt: str, role=None, limit: int = -1, offset: int = 0):
    session = SESSION()
    try:
        if not prompt or not prompt.strip():
            query = session.query(User)
            if role is not None:
                query = query.filter(User.role == role)
            if limit > 0:
                query = query.limit(limit)
            if offset > 0:
                query = query.offset(offset)
            users = query.all()
            for u in users:
                session.expunge(u)
            return users

        cleaned_prompt = prompt.strip()

        # поиск по ID: "#5" или "№5"
        id_match = re.match(r"^[#№]\s*(\d+)$", cleaned_prompt)
        if id_match:
            user_id = int(id_match.group(1))
            query = session.query(User).filter(User.id == user_id)
            if role is not None:
                query = query.filter(User.role == role)
            user = query.first()
            if user:
                session.expunge(user)
                return [user]
            return []

        keywords = [kw.strip().lower() for kw in cleaned_prompt.split() if kw.strip()]

        conditions = []
        score_parts = []

        for keyword in keywords:
            pattern = f"%{keyword}%"
            cond = or_(
                func.lower(User.username).like(pattern),
                func.lower(User.email).like(pattern),
                func.lower(User.role).like(pattern),
            )
            conditions.append(cond)
            score_parts.append(case((func.lower(User.username).like(pattern), 10), else_=0))
            score_parts.append(case((func.lower(User.email).like(pattern), 6), else_=0))
            score_parts.append(case((func.lower(User.role).like(pattern), 2), else_=0))

        final_filter = and_(*conditions) if conditions else True
        relevance = sum(score_parts)

        query = session.query(
            User,
            relevance.label("relevance_score"),
        ).filter(final_filter)

        if role is not None:
            query = query.filter(User.role == role)

        query = query.order_by(desc("relevance_score"))

        if limit > 0:
            query = query.limit(limit)
        if offset > 0:
            query = query.offset(offset)

        results = query.all()

        users = []
        for user, _score in results:
            session.expunge(user)
            users.append(user)
        return users
    except Exception:
        return []
    finally:
        session.close()


def update_user(user_id, email=None, password=None, username=None, role=None, avatar=None):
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
        if avatar is not None:
            user.avatar = avatar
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

def add_seller(uid, store_name, avatar="", status="pending"):
    session = SESSION()
    try:
        if session.query(Seller).filter_by(uid=uid).first():
            return False
        seller = Seller(uid=uid, store_name=store_name, status=status, avatar=avatar)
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
        seller = session.query(Seller).options(
            selectinload(Seller.products)
        ).filter_by(id=seller_id).first()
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
        query = session.query(Seller).order_by(Seller.create.desc())  # <-- поле формы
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


def search_seller(prompt: str, status=None, limit: int = -1, offset: int = 0):
    session = SESSION()
    try:
        if not prompt or not prompt.strip():
            query = session.query(Seller)
            if status is not None:
                query = query.filter(Seller.status == status)
            if limit > 0:
                query = query.limit(limit)
            if offset > 0:
                query = query.offset(offset)
            sellers = query.all()
            for s in sellers:
                session.expunge(s)
            return sellers

        cleaned_prompt = prompt.strip()

        # поиск по ID: "#5" или "№5"
        id_match = re.match(r"^[#№]\s*(\d+)$", cleaned_prompt)
        if id_match:
            seller_id = int(id_match.group(1))
            query = session.query(Seller).filter(Seller.id == seller_id)
            if status is not None:
                query = query.filter(Seller.status == status)
            seller = query.first()
            if seller:
                session.expunge(seller)
                return [seller]
            return []

        keywords = [kw.strip().lower() for kw in cleaned_prompt.split() if kw.strip()]

        conditions = []
        score_parts = []

        for keyword in keywords:
            pattern = f"%{keyword}%"
            cond = or_(
                func.lower(Seller.store_name).like(pattern),
                func.lower(Seller.status).like(pattern),
            )
            conditions.append(cond)
            score_parts.append(case((func.lower(Seller.store_name).like(pattern), 10), else_=0))
            score_parts.append(case((func.lower(Seller.status).like(pattern), 2), else_=0))

        final_filter = and_(*conditions) if conditions else True
        relevance = sum(score_parts)

        query = session.query(
            Seller,
            relevance.label("relevance_score"),
        ).filter(final_filter)

        if status is not None:
            query = query.filter(Seller.status == status)

        query = query.order_by(desc("relevance_score"))

        if limit > 0:
            query = query.limit(limit)
        if offset > 0:
            query = query.offset(offset)

        results = query.all()

        sellers = []
        for seller, _score in results:
            session.expunge(seller)
            sellers.append(seller)
        return sellers
    except Exception:
        return []
    finally:
        session.close()


def update_seller(seller_id, store_name=None, status=None, avatar=None):
    session = SESSION()
    if True:
    #try:
        seller = session.query(Seller).filter_by(id=seller_id).first()
        if not seller:
            return False
        if store_name is not None:
            seller.store_name = store_name
        if status is not None:
            seller.status = status
        if avatar is not None:
            seller.avatar = avatar
        session.commit()
        return True
    #except Exception:
    #    session.rollback()
    #    return False
    #finally:
    #    session.close()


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
# Корзина (Cart / CartItem)
# =========================

def get_or_create_cart(uid):
    session = SESSION()
    try:
        cart = session.query(Cart).options(
            selectinload(Cart.items)
        ).filter_by(uid=uid).first()
        if not cart:
            cart = Cart(uid=uid)
            session.add(cart)
            session.commit()
            cart = session.query(Cart).options(
                selectinload(Cart.items)
            ).filter_by(uid=uid).first()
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
            selectinload(Cart.items)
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
        product = session.query(CartItem).filter_by(id=product_id).first()  # <-- проверка товара
        # если проверка товара нужна через Product — импортируйте Product из ..forms
        cart = session.query(Cart).filter_by(uid=uid).first()
        if not cart:
            cart = Cart(uid=uid)
            session.add(cart)
            session.flush()

        item = session.query(CartItem).filter_by(
            cart_id=cart.id, product_id=product_id
        ).first()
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