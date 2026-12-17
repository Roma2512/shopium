from web.libs import *
import base64
import hashlib
import io
from PIL import Image

class ApiPages:
    def __init__(self, app, auth: Authorization):
        self.app = app
        self.auth = auth

        self.app.add_url_rule("/api", view_func=self.apiPage, methods=['GET', 'POST'])

    def _to_json(self, obj):
        return {c.name: getattr(obj, c.name) for c in obj.__table__.columns}

    def apiPage(self):
        if request.method != 'POST': return jsonify({"ok": True})

        #try:
        if True:
            data = request.get_json(silent=True) or {}
            print(data)
            if not isinstance(data, dict): return jsonify({"ok": False})

            match data.get("mode", ""):
                case "products":
                    products = []
                    limit, offset = data.get("limit", 30),data.get("offset", 0)
                    if limit > 100 or limit < 1:
                        return jsonify({"ok": False})

                    for product in search_products(
                        data.get("prompt", ""),
                        status=data.get("status"),
                        seller_id=data.get("sid"),
                        limit=limit,
                        offset=offset,
                        category=data.get("category")
                    ):
                        products.append(self._to_json(product))

                    return jsonify({"ok": True, "products": products})

                case "categories":
                    categories = []
                    limit, offset = data.get("limit", 30), data.get("offset", 0)
                    if limit > 100 or limit < 1:
                        return jsonify({"ok": False})
                    for category in search_categories(data.get("prompt", ""), limit=limit, offset=offset):
                        categories.append(self._to_json(category))
                    return jsonify({"ok": True, "categories": categories})

                case "reviews":
                    reviews = []
                    limit, offset = data.get("limit", 30), data.get("offset", 0)
                    if limit > 100 or limit < 1:
                        return jsonify({"ok": False})
                    pid = data.get("pid")
                    sid = data.get("sid")
                    raw_reviews = get_reviews(
                        product_id=pid,
                        uid=data.get("uid"),
                        seller_id=sid,
                        limit=limit,
                        offset=offset
                    )

                    review_user_ids = {r.uid for r in raw_reviews if r.uid is not None}
                    review_product_ids = {r.product_id for r in raw_reviews if r.product_id is not None}
                    review_users = {}
                    review_products = {}
                    if review_user_ids or review_product_ids:
                        db_session = SESSION()
                        try:
                            if review_user_ids:
                                for user_obj in db_session.query(User).filter(User.id.in_(review_user_ids)).all():
                                    review_users[user_obj.id] = {
                                        "username": user_obj.username,
                                        "avatar": user_obj.avatar
                                    }
                            if review_product_ids:
                                for product in db_session.query(Product).filter(Product.id.in_(review_product_ids)).all():
                                    review_products[product.id] = product.title
                        finally:
                            db_session.close()

                    for review in raw_reviews:
                        item = self._to_json(review)
                        user_info = review_users.get(review.uid) or {}
                        item["username"] = user_info.get("username")
                        item["avatar"] = user_info.get("avatar")
                        item["product_title"] = review_products.get(review.product_id)
                        reviews.append(item)
                    return jsonify({"ok": True, "reviews": reviews})

                case "sellers":
                    sellers = []
                    limit, offset = data.get("limit", 30),data.get("offset", 0)
                    if limit > 100 or limit < 1:
                        return jsonify({"ok": False})
                    for seller in search_seller(data.get("prompt", ""), data.get("status"), limit, offset):
                        sellers.append(self._to_json(seller))

                    return jsonify({"ok": True, "sellers": sellers})

                case "users":
                    users = []
                    limit, offset = data.get("limit", 30),data.get("offset", 0)
                    if limit > 100 or limit < 1:
                        return jsonify({"ok": False})
                    for user in search_user(data.get("prompt", ""), data.get("role"), limit, offset):
                        users.append(self._to_json(user))

                    return jsonify({"ok": True, "users": users})

                case "orders":
                    orders = []
                    limit, offset = data.get("limit", 30),data.get("offset", 0)
                    if limit > 100 or limit < 1:
                        return jsonify({"ok": False})
                    raw_orders = search_order(
                        data.get("prompt", ""),
                        data.get("status"),
                        data.get("sid"),
                        data.get("pid"),
                        limit=limit,
                        offset=offset
                    )

                    product_ids = {o.product_id for o in raw_orders if o.product_id is not None}
                    user_ids = {o.uid for o in raw_orders if o.uid is not None}
                    products_map = {}
                    users_map = {}
                    if product_ids or user_ids:
                        db_session = SESSION()
                        try:
                            if product_ids:
                                for product in db_session.query(Product).filter(Product.id.in_(product_ids)).all():
                                    products_map[product.id] = product.title
                            if user_ids:
                                for user_obj in db_session.query(User).filter(User.id.in_(user_ids)).all():
                                    users_map[user_obj.id] = {
                                        "username": user_obj.username,
                                        "avatar": user_obj.avatar
                                    }
                        finally:
                            db_session.close()

                    for order in raw_orders:
                        item = self._to_json(order)
                        product_title = products_map.get(order.product_id)
                        user_info = users_map.get(order.uid) or {}
                        item["username"] = user_info.get("username")
                        item["user_avatar"] = user_info.get("avatar")
                        item["product_title"] = product_title
                        item["items"] = [{
                            "product_id": order.product_id,
                            "product_title": product_title,
                            "quantity": order.quantity
                        }]
                        orders.append(item)

                    return jsonify({"ok": True, "orders": orders})

                case "add_cart":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user: return jsonify({"ok": False})
                    cart = get_or_create_cart(user.id)
                    product = get_product(data.get("pid"))
                    if not product: return jsonify({"ok": False})
                    try:
                        quantity = int(data.get("quantity", 1))
                    except (TypeError, ValueError):
                        quantity = 1
                    if quantity < 1:
                        return jsonify({"ok": False})

                    cart_item = next((pr for pr in cart.items if pr.product_id == product.id), None)
                    if cart_item:
                        ok = update_cart_item(cart_item.id, cart_item.quantity + quantity)
                        return jsonify({"ok": bool(ok), "cid": cart_item.id})
                    if not add_cart_item(user.id, product.id, quantity):
                        return jsonify({"ok": False})
                    cart = get_cart(user.id)
                    new_item = next((pr for pr in cart.items if pr.product_id == product.id), None) if cart else None
                    return jsonify({"ok": True, "cid": new_item.id if new_item else None})

                case "cart":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user: return jsonify({"ok": False})
                    cart = get_or_create_cart(user.id)

                    products = []
                    for item in cart.items:
                        products.append({
                            "cid": item.id,
                            "product": self._to_json(get_product(item.product_id)),
                            "quantity": item.quantity
                        })

                    return jsonify({"ok": True, "cart": products})

                case "set_quantity":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user: return jsonify({"ok": False})
                    cart = get_cart(user.id)
                    if not cart: return jsonify({"ok": False})
                    quantity = data.get("quantity")
                    if quantity is None: return jsonify({"ok": False})
                    if quantity < 1:
                        return jsonify({"ok": bool(remove_cart_item(data.get("cid", 0)))})

                    return jsonify({"ok": bool(update_cart_item(data.get("cid", 0), quantity))})

                case "order":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user: return jsonify({"ok": False})
                    product = get_product(data.get("pid"))
                    if not product: return jsonify({"ok": False})
                    address = data.get("address", "")
                    #TODO if not address: return jsonify({"ok": False})

                    quantity = data.get("quantity", 1)
                    if quantity < 1 and quantity < product.quantity: return jsonify({"ok": False})
                    if not add_order(user.id, address, product.id, quantity): return jsonify({"ok": False})

                    for item in user.cart.items:
                        if item.product_id == product.id:
                            remove_cart_item(item.id)
                            break

                    return jsonify({"ok": True})

                case "order_cart":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user: return jsonify({"ok": False})
                    cart = get_cart(user.id)
                    if not cart: return jsonify({"ok": False})
                    address = data.get("address", "")
                    #TODO if not address: return jsonify({"ok": False})

                    for item in cart.items:
                        add_order(user.id, address, item.product_id, item.quantity)

                    clear_cart(user.id)
                    return jsonify({"ok": True})

                case "send_review":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user: return jsonify({"ok": False})
                    product = get_product(data.get("pid"))
                    if not product: return {"ok": False}
                    for order in get_orders(user.id, "delivered"):
                        if order.product_id == data.get("pid"):
                            return jsonify({"ok": add_review(product.id, product.seller_id, user.id, data.get("rating", 0), data.get("text", ""))})

                    return jsonify({"ok": False})

                case "auth":
                    user = self.auth.auth_user(data.get("token", ""))
                    return jsonify({"ok": True,
                            "user": {
                                "id": user.id,
                                "email": user.email,
                                "username": user.username,
                                "role": user.role,
                                "create": user.create.isoformat()
                            }
                        })

                case "settings":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user: return jsonify({"ok": False})
                    return jsonify({"ok": update_user(user.id, email=data.get("email", user.email), username=data.get("username", user.username))})

                case "avatar":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user: return jsonify({"ok": False})

                    data_url = data.get("avatar", "")
                    if not isinstance(data_url, str) or not data_url.startswith("data:image/") or "," not in data_url:
                        return jsonify({"ok": False})

                    try:
                        _header, b64 = data_url.split(",", 1)
                        raw = base64.b64decode(b64)
                        if not raw:
                            return jsonify({"ok": False})

                        with Image.open(io.BytesIO(raw)) as img:
                            if img.mode != "RGBA":
                                img = img.convert("RGBA")
                            img = img.resize((512, 512))
                            out = io.BytesIO()
                            img.save(out, format="WEBP", quality=90)
                            webp = out.getvalue()

                        fname = hashlib.sha256(webp).hexdigest()
                        path = os.path.join("assets", "avatars", fname)
                        os.makedirs(os.path.dirname(path), exist_ok=True)
                        with open(path, "wb") as f:
                            f.write(webp)

                        if not update_user(user.id, avatar=fname):
                            return jsonify({"ok": False})
                        return jsonify({"ok": True, "avatar": fname})
                    except Exception:
                        return jsonify({"ok": False})

                case "password":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user: return jsonify({"ok": False})
                    password = data.get("password", "")
                    new_password = data.get("new_password", "")
                    if not verify_password(password, user.password):
                        return {"ok": False, "err": 0}

                    if len(new_password) < 6:
                        return jsonify({"ok": False, "err": 1})

                    return jsonify({"ok": update_user(user.id, password=hash_password(new_password))})

                case "login":
                    identifier = data.get("identifier" or "").strip()
                    password = data.get("password", "")
                    user = get_user_by_identifier(identifier)
                    if user and verify_password(password, user.password):
                        return jsonify({"ok": True, "token": self.auth.add_token(user.id)})
                    else:
                        return jsonify({"ok": False, "err": 1})

                case "registration":
                    username = (data.get("username") or "").strip()
                    email = (data.get("email") or "").strip().lower()
                    password = data.get("password", "")

                    # --- Валидация ---
                    if not username or not email or not password:
                        return jsonify({"ok": False, "err": 1})
                    if len(username) < 2 or len(username) > 32:
                        return jsonify({"ok": False, "err": 2})
                    if "@" in username:
                        return jsonify({"ok": False, "err": 3})
                    if len(password) < 6:
                        return jsonify({"ok": False, "err": 4})
                    if "@" not in email or "." not in email.split("@")[-1]:
                        return jsonify({"ok": False, "err": 5})

                    # --- Уникальность username (email проверяет add_user) ---
                    if get_user_by_username(username):
                        return jsonify({"ok": False, "err": 6})

                    # --- Создание ---
                    user = add_user(email=email, password=hash_password(password), username=username, role="customer")
                    if not user:
                        return jsonify({"ok": False, "err": 7})

                    return jsonify({"ok": True, "token": self.auth.add_token(user.id)})

                case "product_action":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or user.role != "admin": return {"ok": False}

                    product = get_product(data.get("pid"))
                    if not product: return jsonify({"ok": False})
                    status = {"approve": "active", "reject": "draft", "block": "blocked", "unblock": "draft", "unarchive": "active", "archive": "archived"}.get(data.get("action", ""))
                    if not status: return jsonify({"ok": False})
                    return jsonify({"ok": update_product(product.id, status=status)})

                case "category_add":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or user.role != "admin": return jsonify({"ok": False})
                    name = (data.get("name") or "").strip()
                    if not name or len(name) > 255: return jsonify({"ok": False})
                    return jsonify({"ok": bool(add_category(name))})

                case "category_update":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or user.role != "admin": return jsonify({"ok": False})
                    cid = data.get("cid", data.get("id"))
                    name = (data.get("name") or "").strip()
                    if not cid or not name or len(name) > 255: return jsonify({"ok": False})
                    return jsonify({"ok": bool(update_category(cid, name=name))})

                case "category_delete":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or user.role != "admin": return jsonify({"ok": False})
                    cid = data.get("cid", data.get("id"))
                    if not cid: return jsonify({"ok": False})
                    return jsonify({"ok": bool(remove_category(cid))})

                case "seller_action":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or user.role != "admin": return {"ok": False}

                    seller = get_seller(data.get("sid"))
                    if not seller: return jsonify({"ok": False})
                    status = {"approve": "active", "reject": "archived", "block": "blocked", "unblock": "archived"}.get(data.get("action", ""))
                    if not status: return jsonify({"ok": False})
                    if status == "active":
                        update_user(seller.uid, role="seller")
                    else:
                        update_user(seller.uid, role="customer")
                    return jsonify({"ok": update_seller(seller.id, status=status)})

                case "user_action":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or user.role != "admin": return {"ok": False}

                    sel_user = get_user(data.get("uid"))
                    if not sel_user: return jsonify({"ok": False})
                    role = {"to_seller": "seller", "to_admin": "admin", "to_customer": "customer"}.get(data.get("action", ""))
                    if not role: return jsonify({"ok": False})
                    return jsonify({"ok": update_user(sel_user.id, role=role)})

                case "order_action":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or user.role != "admin": return {"ok": False}

                    order = get_order(data.get("oid"))
                    if not order: return jsonify({"ok": False})
                    status = {"send": "sent", "deliver": "delivered", "cancel": "cancelled"}.get(data.get("action", ""))
                    if not status: return jsonify({"ok": False})
                    return jsonify({"ok": update_order_status(order.id, status)})

                case "seller_create":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or user.role == "seller" or user.role == "admin": return {"ok": False}

                    store_name = data.get("store_name", "")
                    if 4 > len(store_name) > 70:
                        return jsonify({"ok": False})
                    return jsonify({"ok": add_seller(user.id, store_name=store_name) != False})

                case "seller_update":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or not user.seller: return {"ok": False}
                    store_name = data.get("store_name", "")
                    if 4 > len(store_name) > 70:
                        return jsonify({"ok": False})
                    return jsonify({"ok": update_seller(user.seller.id, store_name=store_name, status="pending")})

                case "seller_submit":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or not user.seller or user.seller.status == "pending": return jsonify({"ok": False})
                    product = get_product(data.get("pid"))
                    if not product: return jsonify({"ok": False})

                    return jsonify({"ok": bool(update_product(product.id, status="pending"))})

                case "seller_archive":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or not user.seller or user.seller.status == "pending": return jsonify({"ok": False})
                    product = get_product(data.get("pid"))
                    if not product: return jsonify({"ok": False})

                    return jsonify({"ok": bool(update_product(product.id, status="archive"))})

                case "seller_unarchive":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or not user.seller or user.seller.status == "pending": return jsonify({"ok": False})
                    product = get_product(data.get("pid"))
                    if not product: return jsonify({"ok": False})

                    return jsonify({"ok": bool(update_product(product.id, status="draft"))})

                case "seller_delete":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or not user.seller or user.seller.status == "pending": return jsonify({"ok": False})
                    product = get_product(data.get("pid"))
                    if not product: return jsonify({"ok": False})

                    return jsonify({"ok": bool(remove_product(product.id))})

                case "seller_avatar":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or not user.seller: return jsonify({"ok": False})

                    data_url = data.get("avatar", "")
                    if not isinstance(data_url, str) or not data_url.startswith("data:image/") or "," not in data_url:
                        return jsonify({"ok": False})

                    _header, b64 = data_url.split(",", 1)
                    raw = base64.b64decode(b64)
                    if not raw:
                        return jsonify({"ok": False})

                    with Image.open(io.BytesIO(raw)) as img:
                        if img.mode != "RGBA":
                            img = img.convert("RGBA")
                        out = io.BytesIO()
                        img.resize((512,512))
                        img.save(out, format="WEBP", quality=90)
                        webp = out.getvalue()

                    fname = hashlib.sha256(webp).hexdigest()
                    path = os.path.join("assets", "avatars", fname)
                    os.makedirs(os.path.dirname(path), exist_ok=True)
                    with open(path, "wb") as f:
                        f.write(webp)

                    return jsonify({"ok": bool(update_seller(user.seller.id, avatar=fname, status="pending"))})

                case "seller_save":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or not user.seller or user.seller.status == "pending": return jsonify({"ok": False})
                    product = get_product(data.get("pid"))
                    if not product:
                        out = add_product(seller_id=user.seller.id , title=data.get("title"), description=data.get("description"), price=data.get("price"), stock=data.get("stock"))
                    else:
                        if not user.seller.id == product.seller_id: return jsonify({"ok": False})

                        out = update_product(product_id=product.id, title=data.get("title"), description=data.get("description"), price=data.get("price"), stock=data.get("stock"), status="draft")
                    return jsonify({"ok": bool(out)})

                case "seller_order":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or not user.seller: return jsonify({"ok": False})
                    order = get_order(data.get("oid"))
                    if not order or order.seller_id != user.seller.id: return jsonify({"ok": False})

                    status = {"send": "sent", "deliver": "delivered", "cancel": "cancelled"}.get(data.get("action", ""))
                    if not status: return jsonify({"ok": False})
                    return jsonify({"ok": update_order_status(order.id, status)})

                case "product_image":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or not user.seller: return jsonify({"ok": False})
                    product = get_product(data.get("pid"))
                    if not product or product.seller_id != user.seller.id: return jsonify({"ok": False})

                    data_url = data.get("image", "")
                    if not isinstance(data_url, str) or not data_url.startswith("data:image/") or "," not in data_url:
                        return jsonify({"ok": False})

                    _header, b64 = data_url.split(",", 1)
                    raw = base64.b64decode(b64)
                    if not raw: return jsonify({"ok": False})

                    with Image.open(io.BytesIO(raw)) as img:
                        if img.mode != "RGBA":
                            img = img.convert("RGBA")
                        out = io.BytesIO()
                        img.resize((1024, 1024))
                        img.save(out, format="WEBP", quality=90)
                        webp = out.getvalue()

                    fname = hashlib.sha256(webp).hexdigest()
                    path = os.path.join("assets", "products", fname)
                    os.makedirs(os.path.dirname(path), exist_ok=True)
                    with open(path, "wb") as f:
                        f.write(webp)
                    if not product.images:
                        product.images = []
                    product.images.append(fname)
                    out = update_product(product.id, images=product.images, status="draft")
                    if not out: return jsonify({"ok": False})
                    return jsonify({"ok": True, "url": fname})

                case "del_product_image":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or not user.seller or user.seller.status == "pending": return jsonify({"ok": False})
                    product = get_product(data.get("pid"))
                    if not product: return jsonify({"ok": False})
                    image = data.get("image", "")
                    if not image: return jsonify({"ok": False})

                    product.images.remove(image)
                    out = update_product(product.id, images=product.images)

                    if not find_product_image(data.get("pid", 0), image):
                        os.remove(os.path.join("assets/products", image))
                    return {"ok": out}

                case _:
                    return jsonify({"ok": False,"message":"Mode not found"})
        #except:
        #    return jsonify({"ok": False})