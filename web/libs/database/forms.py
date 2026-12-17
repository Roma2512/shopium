from sqlalchemy.ext.declarative import declarative_base
from datetime import datetime, timezone
from sqlalchemy.orm import relationship
import sqlalchemy as db
import uuid

DataBase = declarative_base()


# Пользователи --------------------------------

class User(DataBase):
    __tablename__ = 'users'
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(255), unique=True, nullable=False)
    password = db.Column(db.String, nullable=False)
    username = db.Column(db.String(32), nullable=False)
    avatar = db.Column(db.String, nullable=True, default="")
    role = db.Column(db.String(20), nullable=False, default="customer")  # customer / seller / admin
    create = db.Column(db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))

    seller = relationship('Seller', backref='user', uselist=False, lazy=True)
    cart = relationship('Cart', backref='user', uselist=False, lazy=True)
    orders = relationship('Order', backref='user', lazy=True)


# Продавцы --------------------------------

class Seller(DataBase):
    __tablename__ = 'sellers'
    id = db.Column(db.Integer, primary_key=True)
    uid = db.Column(db.Integer, db.ForeignKey('users.id'), unique=True, nullable=False)
    avatar = db.Column(db.String, nullable=False)
    store_name = db.Column(db.String(255), nullable=False)
    status = db.Column(db.String(20), nullable=False, default="pending")  # pending / active / blocked
    create = db.Column(db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))

    reviews = relationship('Review', backref='seller', lazy=True)
    products = relationship('Product', back_populates='seller', lazy=True)


# Каталог --------------------------------

class Product(DataBase):
    __tablename__ = 'products'
    id = db.Column(db.Integer, primary_key=True)
    seller_id = db.Column(db.Integer, db.ForeignKey('sellers.id'), nullable=False)
    category_id = db.Column(db.Integer, db.ForeignKey('categories.id'), nullable=True)
    title = db.Column(db.String(500), nullable=False)
    description = db.Column(db.String, nullable=False, default="")
    price = db.Column(db.Float, nullable=False, default=0.0)
    stock = db.Column(db.Integer, nullable=False, default=0)
    images = db.Column(db.JSON, nullable=False, default=[])
    status = db.Column(db.String(20), nullable=False, default="draft")  # draft / active / archived / pending
    create = db.Column(db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))
    data = db.Column(db.JSON, nullable=False, default={})

    seller = relationship('Seller', back_populates='products', lazy=True)

class Category(DataBase):
    __tablename__ = 'categories'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(255), nullable=False, unique=True)
    create = db.Column(db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))

    products = relationship('Product', backref='category', lazy=True)

# Корзина --------------------------------

class Cart(DataBase):
    __tablename__ = 'carts'
    id = db.Column(db.Integer, primary_key=True)
    uid = db.Column(db.Integer, db.ForeignKey('users.id'), unique=True, nullable=False)

    items = relationship('CartItem', backref='cart', lazy=True)


class CartItem(DataBase):
    __tablename__ = 'cart_items'
    id = db.Column(db.Integer, primary_key=True)
    cart_id = db.Column(db.Integer, db.ForeignKey('carts.id'), nullable=False)
    product_id = db.Column(db.Integer, db.ForeignKey('products.id'), nullable=False)
    quantity = db.Column(db.Integer, nullable=False, default=1)


# Заказы --------------------------------

class Order(DataBase):
    __tablename__ = 'orders'
    id = db.Column(db.Integer, primary_key=True)
    uid = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    status = db.Column(db.String(30), nullable=False, default="created") #created, sent, delivered
    total = db.Column(db.Float, nullable=False, default=0.0)
    address = db.Column(db.String, nullable=False, default="created")
    create = db.Column(db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))

    items = relationship('OrderItem', backref='order', lazy=True)


class OrderItem(DataBase):
    __tablename__ = 'order_items'
    id = db.Column(db.Integer, primary_key=True)
    order_id = db.Column(db.Integer, db.ForeignKey('orders.id'), nullable=False)
    product_id = db.Column(db.Integer, db.ForeignKey('products.id'), nullable=False)
    quantity = db.Column(db.Integer, nullable=False, default=1)
    price = db.Column(db.Float, nullable=False, default=0.0)


# Отзывы --------------------------------

class Review(DataBase):
    __tablename__ = 'reviews'
    id = db.Column(db.Integer, primary_key=True)
    product_id = db.Column(db.Integer, db.ForeignKey('products.id'), nullable=False)
    seller_id = db.Column(db.Integer, db.ForeignKey('sellers.id'), nullable=False)
    uid = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    rating = db.Column(db.Integer, nullable=False, default=5)
    comment = db.Column(db.String, nullable=False, default="")
    create = db.Column(db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))