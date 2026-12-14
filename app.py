from pages import *

app = Flask(__name__)

ApiPages(app)
ProductsPages(app)
AuthPages(app)

if __name__ == '__main__':
    app.run(debug=True)