from pages import *

app = Flask(__name__)
auth = Authorization()

ApiPages(app, auth)
ProductsPages(app, auth)
ProfilePages(app, auth)
AuthPages(app, auth)
AdminPages(app, auth)
SellerPages(app, auth)

if __name__ == '__main__':
    app.run(host="0.0.0.0", debug=True)