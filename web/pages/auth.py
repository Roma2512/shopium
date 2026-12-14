from libs import *

class AuthPages:
    def __init__(self, app, auth: Authorization):
        self.app = app
        self.auth = auth

        self.app.add_url_rule("/auth/<mode>", view_func=self.authPage)
        self.app.add_url_rule("/auth", view_func=lambda: redirect("/auth/login"))

    def authPage(self, mode):
        return render_template("auth.html", mode=mode)