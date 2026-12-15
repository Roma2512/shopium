from web.libs import *

class GlobalsPages:
    def __init__(self, app, auth: Authorization):
        self.app = app
        self.auth = auth

        self.app.add_template_global(self.getProduct, 'get_product')

    def getProduct(self, product_id):
        return get_product(product_id)