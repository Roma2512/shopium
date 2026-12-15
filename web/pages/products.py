from web.libs import *

class ProductsPages:
    def __init__(self, app, auth: Authorization):
        self.app = app
        self.auth = auth

        self.app.add_url_rule("/", view_func=self.productsPage)
        self.app.add_url_rule("/product/<int:product_id>", view_func=self.productPage)

    def productsPage(self):
        return render_template("products.html", user=self.auth.auth_user(request.cookies.get("token")))

    def productPage(self, product_id):
        product = get_product(product_id)
        if not product: return render_template("product.html", product=None, user=self.auth.auth_user(request.cookies.get("token")))
        return render_template("product.html", product=product, user=self.auth.auth_user(request.cookies.get("token")))