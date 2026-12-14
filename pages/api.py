from libs import *

class ApiPages:
    def __init__(self, app):
        self.app = app

        self.app.add_url_rule("/api", view_func=self.apiPage, methods=['GET', 'POST'])

    def _to_json(self, obj):
        return {c.name: getattr(obj, c.name) for c in obj.__table__.columns}

    def apiPage(self):
        if request.method != 'POST': return jsonify({"ok": True})

        try:
            data = request.get_json(silent=True) or {}
            if not isinstance(data, dict):
                return jsonify({"ok": False})

            mode = data.get("mode", "")
            apikey = get_apikey(data.get("api"))
            if not apikey:
                return jsonify({"ok": False})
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
                    for product in search_products(data.get("prompt", ""), data.get("status", ""), data.get("limit", 30),data.get("offset", 0)):
                        products.append(self._to_json(product))

                    print(products)
                    return {"ok": True, "products": products}
                case _:
                    return jsonify({"ok": False})
        except:
            return jsonify({"ok": False})