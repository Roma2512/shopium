from web.libs import *

class ProfilePages:
    def __init__(self, app, auth: Authorization):
        self.app = app
        self.auth = auth

        self.app.add_template_global(get_reviews, "get_reviews")

        self.app.add_url_rule("/profile", view_func=self.profilePage)
        self.app.add_url_rule("/avatar/<avatar>", view_func=self.avatarTool)

    def profilePage(self):
        user = self.auth.auth_user(request.cookies.get("token"))
        if user:
            if user.cart and user.cart.items:
                cart_products = [{"item": item, "product": get_product(item.product_id)} for item in user.cart.items]
            else:
                cart_products = []
            if user.orders:
                orders = []
                for order in user.orders:
                    orders.append({"product": get_product(order.product_id), "order": order})
            else:
                orders = []
        else:
            cart_products, orders = [], []
        return render_template("profile.html", user=user, cart=cart_products, orders=orders)

    def avatarTool(self, avatar):
        avatar = avatar.replace("/", "")
        avatar = f"assets/avatars/{avatar}"
        if not os.path.exists(avatar):
            return send_file("static/images/account.webp")
        return send_file(avatar, mimetype=image_mimetype(avatar))