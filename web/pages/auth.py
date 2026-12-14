from web.libs import *

class AuthPages:
    def __init__(self, app, auth: Authorization):
        self.app = app
        self.auth = auth

        self.app.add_url_rule("/auth/<mode>", view_func=self.authPage)
        self.app.add_url_rule("/auth", view_func=self.authPage)

    def authPage(self, mode = "login"):
        return render_template("auth.html", mode=mode)