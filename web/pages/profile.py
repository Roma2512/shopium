from web.libs import *

class ProfilePages:
    def __init__(self, app, auth: Authorization):
        self.app = app
        self.auth = auth

        self.app.add_url_rule("/profile", view_func=self.profilePage)
        self.app.add_url_rule("/avatar/<avatar>", view_func=self.avatarTool)
        self.app.add_url_rule("/seller/<seller_id>", view_func=self.sellerPage)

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
                    for item in order.items:
                        orders.append({"item": item, "product": get_product(item.product_id), "order": order})
            else:
                orders = []
        else:
            cart_products, orders = [], []
        return render_template("profile.html", user=user, cart=cart_products, orders=orders)

    def avatarTool(self, avatar):
        avatar = avatar.replace("/", "")
        return send_file(f"assets/avatars/{avatar}")

    def sellerPage(self, seller_id):
        user = self.auth.auth_user(request.cookies.get("token"))
        seller = get_seller(seller_id)
        return render_template("seller.html", user=user, seller=seller)