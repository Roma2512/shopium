from web.libs import *

class SellerPages:
    def __init__(self, app, auth: Authorization):
        self.app = app
        self.auth = auth

        self.app.add_url_rule("/seller/<seller_id>", view_func=self.sellerPage)
        self.app.add_url_rule("/shop/<page>", view_func=self.editPage)

    def sellerPage(self, seller_id):
        user = self.auth.auth_user(request.cookies.get("token"))
        seller = get_seller(seller_id)
        return render_template("seller.html", user=user, seller=seller)

    def editPage(self, page):
        user = self.auth.auth_user(request.cookies.get("token"))
        if not user: return redirect("/")
        if page == "shop":
            return render_template("seller/shop.html", user=user, seller=user.seller)
        elif page == "orders":
            return render_template("seller/orders.html", user=user, seller=user.seller)
        else:
            if not user.seller:
                return render_template("seller/shop.html", user=user, seller=user.seller)
            return render_template("seller/products.html", user=user, seller=get_seller(page))