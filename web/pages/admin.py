from web.libs import *

class AdminPages:
    def __init__(self, app, auth: Authorization):
        self.app = app
        self.auth = auth

        self.app.add_url_rule("/panel/<page>", view_func=self.panelPage)
        self.app.add_url_rule("/panel", view_func=self.panelPage)

    def panelPage(self, page="products"):
        user = self.auth.auth_user(request.cookies.get("token", ""))
        if not user or user.role != "admin": return redirect("/")
        user = self.auth.auth_user(request.cookies.get("token"))
        return render_template(f"admin/{page}.html", user=user,  product_filter=request.args.get("status"))
