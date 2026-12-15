from web.libs import *

class ProfilePages:
    def __init__(self, app, auth: Authorization):
        self.app = app
        self.auth = auth

        self.app.add_url_rule("/profile", view_func=self.profilePage)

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
                print(orders)
            else:
                orders = []
        else:
            cart_products, orders = [], []
        return render_template("profile.html", user=user, cart=cart_products, orders=orders)