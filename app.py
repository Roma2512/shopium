from pages import *

app = Flask(__name__)

ApiPages(app)

@app.route("/")
def index():
    return render_template("products.html")

if __name__ == '__main__':
    app.run(debug=True)