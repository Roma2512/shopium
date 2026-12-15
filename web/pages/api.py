from web.libs import *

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
            if not isinstance(data, dict):
                return jsonify({"ok": False})

            mode = data.get("mode", "")
            apikey = get_apikey(data.get("api"))
            if not apikey:
                apikey = ApiKey(key="", requests=0, maxRequests=0, permissions=["*"])
            else:
                if "*" not in apikey.permissions and mode not in apikey.permissions:
                    return jsonify({"ok": False})

                if datetime.now(timezone.utc) - as_utc(apikey.lastReset) > timedelta(days=1):
                    reset_apikey(apikey.key)
                    apikey = get_apikey(apikey.key)

                if apikey.maxRequests and apikey.requests >= apikey.maxRequests:
                    return jsonify({"ok": False})

            add_request(apikey.key)
            match data.get("mode"):
                case "products":
                    products = []
                    limit, offset = data.get("limit", 30),data.get("offset", 0)
                    if limit > 100 or limit < 1:
                        return jsonify({"ok": False})
                    for product in search_products(data.get("prompt", ""), data.get("status", ""), limit, offset):
                        products.append(self._to_json(product))

                    return {"ok": True, "products": products}

                case "add_cart":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user: return {"ok": False}
                    cart = get_or_create_cart(user.id)
                    product = get_product(data.get("pid"))
                    if not product: return {"ok": False}
                    cart_item = next((pr for pr in cart.items if pr.id == product.id), None)
                    if cart_item: return {"ok": True}

                    add_cart_item(user.id, product.id)
                    return {"ok": True}

                case "send_review":
                    user = self.auth.auth_user(data.get("token", ""))
                    if not user: return {"ok": False}
                    product = get_product(data.get("pid"))
                    if not product: return {"ok": False}
                    order = get_order(product.id)

                    add_review(product.id, user.id, data.get("rating", 0), data.get("text", ""))
                    return {"ok": True}
                case "auth":
                    user = get_user(self.auth.auth_user(data.get("token", "")))
                    return jsonify({"ok": True,
                            "user": {
                                "id": user.id,
                                "email": user.email,
                                "username": user.username,
                                "role": user.role,
                                "create": user.create
                            }
                        })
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
                        return jsonify({"ok": False, "err": "bad_username"})
                    if "@" in username:
                        return jsonify({"ok": False, "err": "bad_username"})
                    if len(password) < 6:
                        return jsonify({"ok": False, "err": "weak_password"})
                    if "@" not in email or "." not in email.split("@")[-1]:
                        return jsonify({"ok": False, "err": "bad_email"})

                    # --- Уникальность username (email проверяет add_user) ---
                    if get_user_by_username(username):
                        return jsonify({"ok": False, "err": 2})

                    # --- Создание ---
                    user = add_user(email=email, password=hash_password(password), username=username, role="customer")
                    if not user:
                        return jsonify({"ok": False, "err": 3})

                    return jsonify({"ok": True, "token": self.auth.add_token(user.id)})
                case _:
                    return jsonify({"ok": False})
        #except:
        #    return jsonify({"ok": False})