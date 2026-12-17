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
                        return jsonify({"ok": False, "message": "List limit products out of range"})

                    for product in search_products(data.get("prompt", ""), status=data.get("status"), seller_id=data.get("sid"), limit=limit, offset=offset):
                        products.append(self._to_json(product))

                    return jsonify({"ok": True, "products": products})

                case "reviews":
                    reviews = []
                    limit, offset = data.get("limit", 30), data.get("offset", 0)
                    if limit > 100 or limit < 1:
                        return jsonify({"ok": False, "message": "List limit reviews out of range"})
                    pid = data.get("pid")
                    sid = data.get("sid")
                    for review in get_reviews(product_id=pid, uid=data.get("uid"), seller_id=sid, limit=limit, offset=offset):
                        reviews.append(self._to_json(review))
                    return jsonify({"ok": True, "reviews": reviews})

                case "sellers":
                    sellers = []
                    limit, offset = data.get("limit", 30),data.get("offset", 0)
                    if limit > 100 or limit < 1:
                        return jsonify({"ok": False, "message": "List limit sellers out of range"})
                    for seller in search_seller(data.get("prompt", ""), data.get("status"), limit, offset):
                        sellers.append(self._to_json(seller))

                    return jsonify({"ok": True, "sellers": sellers})

                case "users":
                    users = []
                    limit, offset = data.get("limit", 30),data.get("offset", 0)
                    if limit > 100 or limit < 1:
                        return jsonify({"ok": False, "message": "List limit users out of range"})
                    for user in search_user(data.get("prompt", ""), data.get("role"), limit, offset):
                        users.append(self._to_json(user))

                    return jsonify({"ok": True, "users": users})

                case "orders":
                    orders = []
                    limit, offset = data.get("limit", 30),data.get("offset", 0)
                    if limit > 100 or limit < 1:
                        return jsonify({"ok": False, "message": "List limit orders out of range"})
                    for order in search_order(data.get("prompt", ""), data.get("status"), limit=limit, offset=offset):
                        orders.append(self._to_json(order))

                    return jsonify({"ok": True, "orders": orders})

                case "add_cart":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user: return jsonify({"ok": False,"message": "User not logined"})
                    cart = get_or_create_cart(user.id)
                    product = get_product(data.get("pid"))
                    if not product: return jsonify({"ok": False,"message": "Product not found"})
                    cart_item = next((pr for pr in cart.items if pr.id == product.id), None)
                    if cart_item:
                        return jsonify({"ok": update_cart_item(cart_item.id, cart_item.quantity+1)})
                    add_cart_item(user.id, product.id)
                    return jsonify({"ok": True})

                case "cart":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user: return jsonify({"ok": False,"message": "User not logined"})
                    cart = get_or_create_cart(user.id)

                    products = []
                    for item in cart.items:
                        products.append({"product": self._to_json(get_product(item.product_id)), "quantity": item.quantity})

                    return jsonify({"ok": True, "cart": products})

                case "set_quantity":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user: return jsonify({"ok": False, "message": "User not logined"})
                    cart = get_cart(user.id)
                    if not cart: return jsonify({"ok": False, "message": "Cart is empty or not exist"})
                    quantity = data.get("quantity")
                    if not quantity: return jsonify({"ok": False, "message": "Cart is empty or not exist"})
                    if data.get("quantity", 0) < 1: return {"ok": remove_cart_item(data.get("cid", 0))}

                    return {"ok": update_cart_item(data.get("cid", 0), quantity)}

                case "order":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user: return jsonify({"ok": False, "message": "User not logined"})
                    product = get_product(data.get("pid"))
                    if not product: return jsonify({"ok": False, "message": "Product not found"})
                    address = data.get("address", "")
                    #TODO if not address: return jsonify({"ok": False})

                    quantity = data.get("quantity", 1)
                    if quantity < 1 and quantity < product.quantity: return jsonify({"ok": False,"message": ""}) ## TODO error
                    if not add_order(user.id, address, [{"product_id": product.id, "quantity": data.get("quantity", 1)}]): return jsonify({"ok": False,"message": ""}) ## TODO error

                    for item in user.cart.items:
                        if item.product_id == product.id:
                            remove_cart_item(item.id)
                            break

                    return jsonify({"ok": True})

                case "order_cart":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user: return jsonify({"ok": False, "message": "User not logined"})
                    cart = get_cart(user.id)
                    if not cart: return jsonify({"ok": False, "message": "Cart is empty or not exist"})
                    address = data.get("address", "")
                    #TODO if not address: return jsonify({"ok": False})

                    order_items = [{"product_id": item.product_id, "quantity": item.quantity} for item in cart.items]
                    if not add_order(user.id, address, order_items): 
                        return jsonify({"ok": False, "message": "Internal error"})

                    clear_cart(user.id)
                    return jsonify({"ok": True})

                case "send_review":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user: return jsonify({"ok": False, "message": "User not logined"})
                    product = get_product(data.get("pid"))
                    if not product: return {"ok": False, "message": "Product not found"}
                    for order in get_orders(user.id, "delivered"):
                        for order_item in order.items:
                            if order_item.product_id == data.get("pid"):
                                add_review(product.id, product.seller_id, user.id, data.get("rating", 0), data.get("text", ""))
                                return jsonify({"ok": True})

                    return jsonify({"ok": False})

                case "auth":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user: return jsonify({"ok": False, "message": "User not logined"})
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
                    if not user: return jsonify({"ok": False, "message": "User not logined"})
                    return jsonify({"ok": update_user(user.id, email=data.get("email", user.email), username=data.get("username", user.username))})

                case "password":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user: return jsonify({"ok": False, "message": "User not logined"})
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
                    if not user or user.role != "admin": return {"ok": False, "message": "User not logined or not admin"}

                    product = get_product(data.get("pid"))
                    if not product: return jsonify({"ok": False, "message": "Product not found"})
                    status = {"approve": "active", "reject": "archived", "block": "blocked", "unblock": "archived", "unarchive": "active", "archive": "archived"}.get(data.get("action", ""))
                    if not status: return jsonify({"ok": False, "message": "Incorrect action"})
                    return jsonify({"ok": update_product(product.id, status=status)})

                case "seller_action":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or user.role != "admin": return {"ok": False, "message": "User not logined or not admin"}

                    seller = get_seller(data.get("sid"))
                    if not seller: return jsonify({"ok": False, "message": "Permission denied"})
                    status = {"approve": "active", "reject": "archived", "block": "blocked", "unblock": "archived"}.get(data.get("action", ""))
                    if not status: return jsonify({"ok": False, "message": "Incorrect action"})
                    if status == "active":
                        update_user(seller.uid, role="seller")
                    else:
                        update_user(seller.uid, role="customer")
                    return jsonify({"ok": update_seller(seller.id, status=status)})

                case "user_action":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or user.role != "admin": return {"ok": False, "message": "User not logined or not admin"}

                    sel_user = get_user(data.get("uid"))
                    if not sel_user: return jsonify({"ok": False, "message": "User not found"})
                    role = {"to_seller": "seller", "to_admin": "admin", "to_customer": "customer"}.get(data.get("action", ""))
                    if not role: return jsonify({"ok": False, "message": "Incorrect action"})
                    return jsonify({"ok": update_user(sel_user.id, role=role)})

                case "order_action":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or user.role != "admin": return {"ok": False, "message": "User not logined or not admin"}

                    order = get_order(data.get("oid"))
                    if not order: return jsonify({"ok": False, "message": "Order not found"})
                    status = {"send": "sent", "deliver": "delivered", "cancel": "cancelled"}.get(data.get("action", ""))
                    if not status: return jsonify({"ok": False, "message": "Incorrect action"})
                    return jsonify({"ok": update_order_status(order.id, status)})

                case "seller_create":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or user.role == "seller" or user.role == "admin": return {"ok": False, "message": "User not logined or not admin"}

                    store_name = data.get("store_name", "")
                    if 4 > len(store_name) > 70:
                        return jsonify({"ok": False, "message": ""}) ## TODO error
                    return jsonify({"ok": add_seller(user.id, store_name=store_name) != False})

                case "seller_update":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or not user.seller: return {"ok": False, "message": ""} ## TODO error
                    store_name = data.get("store_name", "")
                    if 4 > len(store_name) > 70:
                        return jsonify({"ok": False,"message": ""}) ## TODO error
                    return jsonify({"ok": update_seller(user.seller.id, store_name=store_name, status="pending")})

                case "seller_avatar":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or not user.seller: return jsonify({"ok": False,"message": ""}) ## TODO error

                    data_url = data.get("avatar", "")
                    if not isinstance(data_url, str) or not data_url.startswith("data:image/") or "," not in data_url:
                        return jsonify({"ok": False,"message": ""}) ## TODO error

                    _header, b64 = data_url.split(",", 1)
                    raw = base64.b64decode(b64)
                    if not raw:
                        return jsonify({"ok": False,"message": ""}) ## TODO error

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

                case "product_image":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or not user.seller: return jsonify({"ok": False})
                    product = get_product(data.get("pid"))
                    if not product or product.seller_id != user.seller.id: return jsonify({"ok": False})

                    data_url = data.get("image", "")
                    if not isinstance(data_url, str) or not data_url.startswith("data:image/") or "," not in data_url:
                        return jsonify({"ok": False,"message": ""}) ## TODO error

                    _header, b64 = data_url.split(",", 1)
                    raw = base64.b64decode(b64)
                    if not raw: return jsonify({"ok": False,"message": ""}) ## TODO error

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
                    if not out: return jsonify({"ok": False,"message": ""}) ## TODO error
                    return jsonify({"ok": True, "url": fname})

                case "seller_save":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or not user.seller or user.seller.status == "pending": return jsonify({"ok": False,"message": ""}) ## TODO error
                    product = get_product(data.get("pid"))
                    if not product:
                        out = add_product(seller_id=user.seller.id , title=data.get("title"), description=data.get("description"), price=data.get("price"), stock=data.get("stock"))
                    else:
                        if not user.seller.id == product.seller_id: return jsonify({"ok": False,"message": ""}) ## TODO error

                        out = update_product(product_id=product.id, title=data.get("title"), description=data.get("description"), price=data.get("price"), stock=data.get("stock"), status="draft")
                    return jsonify({"ok": bool(out)})

                case "seller_submit":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or not user.seller or user.seller.status == "pending": return jsonify({"ok": False,"message": ""}) ## TODO error
                    product = get_product(data.get("pid"))
                    if not product: return jsonify({"ok": False,"message": ""}) ## TODO error

                    return jsonify({"ok": bool(update_product(product.id, status="pending"))})

                case _:
                    return jsonify({"ok": False,"message":"Mode not found"})
        #except:
        #    return jsonify({"ok": False})