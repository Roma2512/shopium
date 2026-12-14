from libs import *

class ProductsPages:
    def __init__(self, app, auth: Authorization):
        self.app = app
        self.auth = auth

        self.app.add_url_rule("/", view_func=self.productsPage)

    def productsPage(self):
        return render_template("products.html", user=self.auth.auth_user(request.cookies.get("token")))