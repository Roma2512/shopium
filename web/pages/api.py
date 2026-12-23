from web.libs import *
from PIL import Image
import base64, hashlib, io, random, time, re

class ApiPages:
    def __init__(self, app, auth: Authorization):
        self.app = app
        self.auth = auth

        self.ips_ban = {}
        self.user_ban = {}

        self.app.add_url_rule("/api", view_func=self.apiPage, methods=['GET', 'POST'])

    def _to_json(self, obj):
        return {c.name: getattr(obj, c.name) for c in obj.__table__.columns}

    def apiPage(self):
        if request.method != 'POST': return jsonify({"ok": True})

        #try:
        if True:
            data = request.get_json(silent=True) or {}
            print(data)
            if not isinstance(data, dict):
                return jsonify({"ok": False, "msg": "bad_req"})

            match data.get("mode", ""):
                case "products":
                    products = []
                    limit, offset = int(data.get("limit", 30)), int(data.get("offset", 0))
                    if limit > 100 or limit < 1:
                        return jsonify({"ok": False, "msg": "bad_limit"})

                    for product in search_products(
                        data.get("prompt", ""),
                        status=data.get("status"),
                        seller_id=data.get("sid"),
                        limit=limit,
                        offset=offset,
                        category=data.get("category")
                    ):
                        item = self._to_json(product)
                        item["rating"] = round(get_average_rating(product_id=product.id),1)
                        item["reviews_count"] = get_reviews_count(product_id=product.id)
                        products.append(item)

                    return jsonify({"ok": True, "products": products})

                case "categories":
                    categories = []
                    limit, offset = int(data.get("limit", 30)), int(data.get("offset", 0))
                    if limit > 100 or limit < 1:
                        return jsonify({"ok": False, "msg": "bad_limit"})
                    for category in search_categories(data.get("prompt", ""), limit=limit, offset=offset):
                        categories.append(self._to_json(category))
                    return jsonify({"ok": True, "categories": categories})

                case "reviews":
                    reviews = []
                    limit, offset = int(data.get("limit", 30)), int(data.get("offset", 0))
                    if limit > 100 or limit < 1:
                        return jsonify({"ok": False, "msg": "bad_limit"})
                    pid = data.get("pid")
                    sid = data.get("sid")
                    rating = data.get("rating")
                    prompt = data.get("prompt", "")

                    source = search_review(prompt, product_id=pid, seller_id=sid, rating=rating, user_id=data.get("uid"), limit=limit, offset=offset)
                    for review in source:
                        item = self._to_json(review)
                        item["product"] = self._to_json(get_product(review.product_id))
                        user = get_user(review.uid)
                        if user:
                            item["user"] = {
                                "username": user.username,
                                "avatar": user.avatar
                            }
                        else:
                            item["user"] = False
                        reviews.append(item)
                    return jsonify({"ok": True, "reviews": reviews})

                case "sellers":
                    sellers = []
                    limit, offset = int(data.get("limit", 30)), int(data.get("offset", 0))
                    if limit > 100 or limit < 1:
                        return jsonify({"ok": False, "msg": "bad_limit"})
                    for seller in search_seller(data.get("prompt", ""), data.get("status"), limit, offset):
                        sellers.append(self._to_json(seller))

                    return jsonify({"ok": True, "sellers": sellers})

                case "users":
                    users = []
                    limit, offset = int(data.get("limit", 30)), int(data.get("offset", 0))
                    if limit > 100 or limit < 1:
                        return jsonify({"ok": False, "msg": "bad_limit"})
                    for user in search_user(data.get("prompt", ""), data.get("role"), limit, offset):
                        users.append({
                            "id": user.id,
                            "username": user.username,
                            "email": user.email,
                            "avatar": user.avatar,
                            "role": user.role
                        })

                    return jsonify({"ok": True, "users": users})

                case "orders":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user:
                        return {"ok": False, "msg": "no_auth"}
                    order_uid = data.get("uid") or None
                    if user.role != "admin" and user.role != "seller":
                        if user.id != order_uid:
                            order_uid = user.id

                    orders = []
                    limit, offset = int(data.get("limit", 30)), int(data.get("offset", 0))
                    if limit > 100 or limit < 1:
                        return jsonify({"ok": False, "msg": "bad_limit"})

                    for order in search_order(data.get("prompt", ""), order_uid, data.get("status"), data.get("sid"), data.get("pid"), limit=limit, offset=offset):
                        order_user = get_user(order.uid)
                        item = {
                            "id": order.id,
                            "uid": order.uid,
                            "price": order.price,
                            "status": order.status,
                            "create": order.create
                        }
                        if user.role == "seller" or user.role == "customer":
                            item["address"] = order.address

                        item["product"] = self._to_json(get_product(order.product_id))

                        if user:
                            item["user"] = {
                                "username": order_user.username,
                                "avatar": order_user.avatar
                            }
                        else:
                            item["user"] = False

                        orders.append(item)

                    return jsonify({"ok": True, "orders": orders})

                case "add_cart":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user: return jsonify({"ok": False, "msg": "no_auth"})
                    cart = get_or_create_cart(user.id)
                    product = get_product(data.get("pid"))
                    if not product: return jsonify({"ok": False, "msg": "not_found"})
                    try:
                        quantity = int(data.get("quantity", 1))
                    except (TypeError, ValueError):
                        quantity = 1
                    if quantity < 1:
                        return jsonify({"ok": False, "msg": "bad_qty"})

                    cart_item = next((pr for pr in cart.items if pr.product_id == product.id), None)
                    if cart_item:
                        ok = update_cart_item(cart_item.id, cart_item.quantity + quantity)
                        return jsonify({"ok": bool(ok), **({} if ok else {"msg": "fail"})})
                    if not add_cart_item(user.id, product.id, quantity):
                        return jsonify({"ok": False, "msg": "fail"})
                    cart = get_cart(user.id)
                    new_item = next((pr for pr in cart.items if pr.product_id == product.id), None) if cart else None
                    return jsonify({"ok": True, "cid": new_item.id if new_item else None})

                case "cart":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user: return jsonify({"ok": False, "msg": "no_auth"})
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
                    if not user: return jsonify({"ok": False, "msg": "no_auth"})
                    cart = get_cart(user.id)
                    if not cart: return jsonify({"ok": False, "msg": "no_cart"})
                    quantity = data.get("quantity")
                    quantity = int(quantity) if isinstance(quantity, int) else None
                    if quantity is None: return jsonify({"ok": False, "msg": "bad_qty"})

                    cart_item = None
                    for item in cart.items:
                        if item.id == data.get("cid", 0):
                            cart_item = item
                    if not cart_item: return jsonify({"ok": False, "msg": "no_cart"})

                    if quantity < 1:
                        ok = bool(remove_cart_item(cart_item.id))
                        return jsonify({"ok": ok, **({} if ok else {"msg": "fail"})})

                    ok = bool(update_cart_item(cart_item.id, quantity))
                    return jsonify({"ok": ok, **({} if ok else {"msg": "fail"})})

                case "order":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user: return jsonify({"ok": False, "msg": "no_auth"})
                    address = data.get("address", "")
                    if not address: return jsonify({"ok": False, "msg": "no_address"})

                    if not add_order(user.id, address, data.get("pid", 0), data.get("quantity", 1)):
                        return jsonify({"ok": False, "msg": "fail"})

                    for item in user.cart.items:
                        if item.product_id == data.get("pid", 0):
                            remove_cart_item(item.id)
                            break

                    return jsonify({"ok": True})

                case "order_cart":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user: return jsonify({"ok": False, "msg": "no_auth"})
                    cart = get_cart(user.id)
                    if not cart: return jsonify({"ok": False, "msg": "empty_cart"})
                    address = data.get("address", "")
                    if not address: return jsonify({"ok": False, "msg": "no_address"})

                    for item in cart.items:
                        add_order(user.id, address, item.product_id, item.quantity)

                    clear_cart(user.id)
                    return jsonify({"ok": True})

                case "send_review":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user: return jsonify({"ok": False, "msg": "no_auth"})
                    product = get_product(data.get("pid"))
                    if not product: return jsonify({"ok": False, "msg": "not_found"})

                    if search_review("", product_id=product.id, user_id=user.id):
                        return jsonify({"ok": False, "msg": "dup_review"})

                    for order in get_orders(user.id, "delivered"):
                        if order.product_id == product.id:
                            ok = bool(add_review(product.id, product.seller_id, user.id, data.get("rating", 0), data.get("text", "")))
                            return jsonify({"ok": ok, **({} if ok else {"msg": "fail"})})

                    return jsonify({"ok": False, "msg": "no_delivery"})

                case "auth":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user: return jsonify({"ok": False, "msg": "no_auth"})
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
                    if not user: return jsonify({"ok": False, "msg": "no_auth"})
                    ok = update_user(user.id, email=data.get("email", user.email), username=data.get("username", user.username))
                    return jsonify({"ok": bool(ok), **({} if ok else {"msg": "fail"})})

                case "avatar":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user: return jsonify({"ok": False, "msg": "no_auth"})

                    data_url = data.get("avatar", "")
                    if not isinstance(data_url, str) or not data_url.startswith("data:image/") or "," not in data_url:
                        return jsonify({"ok": False, "msg": "bad_img"})

                    try:
                        _header, b64 = data_url.split(",", 1)
                        raw = base64.b64decode(b64)
                        if not raw:
                            return jsonify({"ok": False, "msg": "empty_img"})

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
                            return jsonify({"ok": False, "msg": "fail"})
                        return jsonify({"ok": True, "avatar": fname})
                    except Exception:
                        return jsonify({"ok": False, "msg": "img_err"})

                case "password":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user: return jsonify({"ok": False, "msg": "no_auth"})
                    password = data.get("password", "")
                    new_password = data.get("new_password", "")
                    if not verify_password(password, user.password):
                        return jsonify({"ok": False, "err": 0})

                    if len(new_password) < 6:
                        return jsonify({"ok": False, "err": 1})

                    ok = update_user(user.id, password=hash_password(new_password))
                    if ok:
                        self.auth.remove_tokens(user.id)
                        return jsonify({"ok": True, "token": self.auth.add_token(user.id)})
                    return jsonify({"ok": False, "msg": "fail"})

                case "login":
                    identifier = (data.get("identifier") or "").strip()
                    password = data.get("password", "")
                    user = get_user_by_identifier(identifier)
                    time.sleep(random.randint(1, 100)/100)
                    if user:
                        user_ban = self.user_ban.get(str(user.id), {})
                        if user_ban and (datetime.now() - user_ban.get("last", datetime.now()) < timedelta(seconds=1) or user_ban.get("attempts", 0) > 5):
                            if datetime.now() - user_ban.get("last", datetime.now()) < timedelta(hours=1):
                                return jsonify({"ok": False, "err": 0})
                        if verify_password(password, user.password):
                            if user_ban:
                                del self.user_ban[str(user.id)]
                            return jsonify({"ok": True, "token": self.auth.add_token(user.id)})
                        else:
                            if not user_ban:
                                self.user_ban[str(user.id)] = {}
                            self.user_ban[str(user.id)]["attempts"] = user_ban.get("attempts", 0) + 1
                            self.user_ban[str(user.id)]["last"] = datetime.now()
                            return jsonify({"ok": False, "err": 1})
                    else:
                        return jsonify({"ok": False, "err": 1})

                case "registration":
                    username = (data.get("username") or "").strip()
                    email = (data.get("email") or "").strip().lower()
                    password = data.get("password", "")

                    if not username or not email or not password:
                        return jsonify({"ok": False, "err": 1})
                    if len(username) < 2 or len(username) > 32:
                        return jsonify({"ok": False, "err": 2})
                    if "@" in username:
                        return jsonify({"ok": False, "err": 3})
                    if len(password) < 6:
                        return jsonify({"ok": False, "err": 4})
                    EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$")
                    if not isinstance(email, str) or not EMAIL_REGEX.match(email.strip()):
                        return jsonify({"ok": False, "err": 5})
                    if get_user_by_username(username):
                        return jsonify({"ok": False, "err": 6})

                    user = add_user(email=email, password=hash_password(password), username=username, role="customer")
                    if not user:
                        return jsonify({"ok": False, "err": 7})

                    return jsonify({"ok": True, "token": self.auth.add_token(user.id)})

                case "product_action":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or user.role != "admin":
                        return jsonify({"ok": False, "msg": "no_access"})

                    product = get_product(data.get("pid"))
                    if not product: return jsonify({"ok": False, "msg": "not_found"})
                    status = {"approve": "active", "reject": "draft", "block": "blocked", "unblock": "draft", "unarchive": "active", "archive": "archived"}.get(data.get("action", ""))
                    if not status: return jsonify({"ok": False, "msg": "bad_action"})
                    ok = update_product(product.id, status=status)
                    return jsonify({"ok": bool(ok), **({} if ok else {"msg": "fail"})})

                case "category_add":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or user.role != "admin":
                        return jsonify({"ok": False, "msg": "no_access"})
                    name = (data.get("name") or "").strip()
                    if not name or len(name) > 255:
                        return jsonify({"ok": False, "msg": "bad_name"})
                    ok = bool(add_category(name))
                    return jsonify({"ok": ok, **({} if ok else {"msg": "fail"})})

                case "category_update":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or user.role != "admin":
                        return jsonify({"ok": False, "msg": "no_access"})
                    cid = data.get("cid", data.get("id"))
                    name = (data.get("name") or "").strip()
                    if not cid or not name or len(name) > 255:
                        return jsonify({"ok": False, "msg": "bad_req"})
                    ok = bool(update_category(cid, name=name))
                    return jsonify({"ok": ok, **({} if ok else {"msg": "fail"})})

                case "category_delete":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or user.role != "admin":
                        return jsonify({"ok": False, "msg": "no_access"})
                    cid = data.get("cid", data.get("id"))
                    if not cid:
                        return jsonify({"ok": False, "msg": "bad_req"})
                    ok = bool(remove_category(cid))
                    return jsonify({"ok": ok, **({} if ok else {"msg": "fail"})})

                case "seller_action":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or user.role != "admin":
                        return jsonify({"ok": False, "msg": "no_access"})

                    seller = get_seller(data.get("sid"))
                    if not seller: return jsonify({"ok": False, "msg": "not_found"})
                    status = {"approve": "active", "reject": "archived", "block": "blocked", "unblock": "archived"}.get(data.get("action", ""))
                    if not status: return jsonify({"ok": False, "msg": "bad_action"})
                    if status == "active":
                        update_user(seller.uid, role="seller")
                    else:
                        update_user(seller.uid, role="customer")
                    ok = update_seller(seller.id, status=status)
                    return jsonify({"ok": bool(ok), **({} if ok else {"msg": "fail"})})

                case "user_action":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or user.role != "admin":
                        return jsonify({"ok": False, "msg": "no_access"})

                    sel_user = get_user(data.get("uid"))
                    if not sel_user: return jsonify({"ok": False, "msg": "not_found"})
                    role = {"to_seller": "seller", "to_admin": "admin", "to_customer": "customer"}.get(data.get("action", ""))
                    if not role: return jsonify({"ok": False, "msg": "bad_action"})
                    ok = update_user(sel_user.id, role=role)
                    return jsonify({"ok": bool(ok), **({} if ok else {"msg": "fail"})})

                case "order_action":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or user.role != "admin":
                        return jsonify({"ok": False, "msg": "no_access"})

                    order = get_order(data.get("oid"))
                    if not order: return jsonify({"ok": False, "msg": "not_found"})
                    status = {"send": "sent", "deliver": "delivered", "cancel": "cancelled"}.get(data.get("action", ""))
                    if not status: return jsonify({"ok": False, "msg": "bad_action"})
                    ok = update_order_status(order.id, status)
                    return jsonify({"ok": bool(ok), **({} if ok else {"msg": "fail"})})

                case "seller_create":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or user.seller or user.role == "admin":
                        return jsonify({"ok": False, "msg": "bad_role"})

                    store_name = data.get("store_name", "")
                    if len(store_name) < 4 or len(store_name) > 70:
                        return jsonify({"ok": False, "msg": "bad_name"})
                    ok = add_seller(user.id, store_name=store_name) != False
                    return jsonify({"ok": bool(ok), **({} if ok else {"msg": "fail"})})

                case "seller_update":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or not user.seller or user.seller.status == "pending":
                        return jsonify({"ok": False, "msg": "pending"})
                    store_name = data.get("store_name", "")
                    if len(store_name) < 4 or len(store_name) > 70:
                        return jsonify({"ok": False, "msg": "bad_name"})
                    ok = update_seller(user.seller.id, store_name=store_name, status="pending")
                    return jsonify({"ok": bool(ok), **({} if ok else {"msg": "fail"})})

                case "seller_submit":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or not user.seller or user.seller.status == "pending":
                        return jsonify({"ok": False, "msg": "pending"})
                    product = get_product(data.get("pid"))
                    if not product or user.seller.id != product.seller_id: return jsonify({"ok": False, "msg": "not_found"})

                    ok = bool(update_product(product.id, status="pending"))
                    return jsonify({"ok": ok, **({} if ok else {"msg": "fail"})})

                case "seller_archive":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or not user.seller or user.seller.status == "pending":
                        return jsonify({"ok": False, "msg": "pending"})
                    product = get_product(data.get("pid"))
                    if not product or user.seller.id != product.seller_id: return jsonify({"ok": False, "msg": "not_found"})

                    ok = bool(update_product(product.id, status="archived"))
                    return jsonify({"ok": ok, **({} if ok else {"msg": "fail"})})

                case "seller_unarchive":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or not user.seller or user.seller.status == "pending":
                        return jsonify({"ok": False, "msg": "pending"})
                    product = get_product(data.get("pid"))
                    if not product or user.seller.id != product.seller_id: return jsonify({"ok": False, "msg": "not_found"})

                    ok = bool(update_product(product.id, status="draft"))
                    return jsonify({"ok": ok, **({} if ok else {"msg": "fail"})})

                case "seller_delete":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or not user.seller or user.seller.status == "pending":
                        return jsonify({"ok": False, "msg": "pending"})
                    product = get_product(data.get("pid"))
                    if not product or user.seller.id != product.seller_id: return jsonify({"ok": False, "msg": "not_found"})

                    ok = bool(remove_product(product.id))
                    return jsonify({"ok": ok, **({} if ok else {"msg": "fail"})})

                case "seller_avatar":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or not user.seller or user.seller.status == "pending":
                        return jsonify({"ok": False, "msg": "no_access"})

                    data_url = data.get("avatar", "")
                    if not isinstance(data_url, str) or not data_url.startswith("data:image/") or "," not in data_url:
                        return jsonify({"ok": False, "msg": "bad_img"})

                    _header, b64 = data_url.split(",", 1)
                    raw = base64.b64decode(b64)
                    if not raw:
                        return jsonify({"ok": False, "msg": "empty_img"})

                    with Image.open(io.BytesIO(raw)) as img:
                        if img.mode != "RGBA":
                            img = img.convert("RGBA")
                        out = io.BytesIO()
                        img = img.resize((512, 512))
                        img.save(out, format="WEBP", quality=90)
                        webp = out.getvalue()

                    fname = hashlib.sha256(webp).hexdigest()
                    path = os.path.join("assets", "avatars", fname)
                    os.makedirs(os.path.dirname(path), exist_ok=True)
                    with open(path, "wb") as f:
                        f.write(webp)

                    ok = update_seller(user.seller.id, avatar=fname, status="pending")
                    return jsonify({"ok": bool(ok), **({} if ok else {"msg": "fail"})})

                case "seller_save":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or not user.seller or user.seller.status == "pending":
                        return jsonify({"ok": False, "msg": "pending"})
                    product = get_product(data.get("pid"))
                    price = data.get("price", 0)
                    stock = data.get("stock", 0)
                    if price <= 0 or price > 100000000:
                        return jsonify({"ok": False, "msg": "invalid_price"})
                    if stock <= 0:
                        return jsonify({"ok": False, "msg": "invalid_stock"})
                    if not product:
                        out = add_product(seller_id=user.seller.id, title=data.get("title"), description=data.get("description"), price=price, stock=stock)
                    else:
                        if not user.seller.id == product.seller_id:
                            return jsonify({"ok": False, "msg": "no_access"})

                        out = update_product(product_id=product.id, title=data.get("title"), description=data.get("description"), price=price, stock=stock, status="draft")
                    ok = bool(out)
                    return jsonify({"ok": ok, **({} if ok else {"msg": "fail"})})

                case "seller_order":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or not user.seller or user.seller.status != "active":
                        return jsonify({"ok": False, "msg": "no_access"})
                    order = get_order(data.get("oid"))
                    if not order or order.seller_id != user.seller.id:
                        return jsonify({"ok": False, "msg": "not_found"})

                    status = {"send": "sent", "deliver": "delivered", "cancel": "cancelled"}.get(data.get("action", ""))
                    if not status: return jsonify({"ok": False, "msg": "bad_action"})
                    ok = update_order_status(order.id, status)
                    return jsonify({"ok": bool(ok), **({} if ok else {"msg": "fail"})})

                case "product_image":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or not user.seller or user.seller.status != "active":
                        return jsonify({"ok": False, "msg": "no_access"})
                    product = get_product(data.get("pid"))
                    if not product or product.seller_id != user.seller.id:
                        return jsonify({"ok": False, "msg": "not_found"})

                    data_url = data.get("image", "")
                    if not isinstance(data_url, str) or not data_url.startswith("data:image/") or "," not in data_url:
                        return jsonify({"ok": False, "msg": "bad_img"})

                    _header, b64 = data_url.split(",", 1)
                    raw = base64.b64decode(b64)
                    if not raw:
                        return jsonify({"ok": False, "msg": "empty_img"})

                    with Image.open(io.BytesIO(raw)) as img:
                        if img.mode != "RGBA":
                            img = img.convert("RGBA")
                        out = io.BytesIO()
                        img = img.resize((1024, 1024))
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
                    if not out:
                        return jsonify({"ok": False, "msg": "fail"})
                    return jsonify({"ok": True, "url": fname})

                case "del_product_image":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or not user.seller or user.seller.status == "pending":
                        return jsonify({"ok": False, "msg": "pending"})
                    product = get_product(data.get("pid"))
                    if not product or product.seller_id != user.seller.id: return jsonify({"ok": False, "msg": "not_found"})
                    image = data.get("image", "")
                    if not image:
                        return jsonify({"ok": False, "msg": "bad_req"})

                    product.images.remove(image)
                    out = update_product(product.id, images=product.images)

                    if not find_product_image(data.get("pid", 0), image):
                        os.remove(os.path.join("assets/products", image))
                    ok = bool(out)
                    return jsonify({"ok": ok, **({} if ok else {"msg": "fail"})})

                case "edit_review":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or user.role != "admin":
                        return jsonify({"ok": False, "msg": "no_access"})

                    rid = data.get("rid")
                    if not rid:
                        return jsonify({"ok": False, "msg": "bad_req"})

                    rating = data.get("rating")
                    comment = data.get("comment")

                    ok = update_review(rid, rating=rating, comment=comment)
                    return jsonify({"ok": bool(ok), **({} if ok else {"msg": "fail"})})

                case "delete_review":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user or user.role != "admin":
                        return jsonify({"ok": False, "msg": "no_access"})

                    rid = data.get("rid")
                    if not rid:
                        return jsonify({"ok": False, "msg": "bad_req"})

                    ok = remove_review(rid)
                    return jsonify({"ok": bool(ok), **({} if ok else {"msg": "fail"})})

                case "update_my_review":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user: return jsonify({"ok": False, "msg": "no_auth"})
                    review = get_review(data.get("rid"))
                    if not review or review.uid != user.id:
                        return jsonify({"ok": False, "msg": "no_access"})
                    rating = data.get("rating")
                    rating = int(rating) if isinstance(rating, int) else None
                    comment = data.get("comment", data.get("text", ""))
                    if rating is not None:
                        try:
                            rating = int(rating)
                        except (TypeError, ValueError):
                            return jsonify({"ok": False, "msg": "bad_rating"})
                        if rating < 1 or rating > 5:
                            return jsonify({"ok": False, "msg": "bad_rating"})
                    ok = update_review(review.id, rating=rating, comment=comment)
                    return jsonify({"ok": bool(ok), **({} if ok else {"msg": "fail"})})

                case "delete_my_review":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user: return jsonify({"ok": False, "msg": "no_auth"})
                    review = get_review(data.get("rid"))
                    if not review or review.uid != user.id:
                        return jsonify({"ok": False, "msg": "no_access"})
                    ok = remove_review(review.id)
                    return jsonify({"ok": bool(ok), **({} if ok else {"msg": "fail"})})

                case _:
                    return jsonify({"ok": False, "msg": "unknown_mode"})
        #except:
        #    return jsonify({"ok": False, "msg": "unknown_error"})
