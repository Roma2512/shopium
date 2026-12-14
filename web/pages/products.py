from libs import *

class ProductsPages:
    def __init__(self, app):
        self.app = app

        self.app.add_url_rule("/", view_func=self.productsPage)

    def productsPage(self):
        return render_template("products.html")