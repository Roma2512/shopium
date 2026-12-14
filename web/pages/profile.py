from libs import *

class ProfilePages:
    def __init__(self, app, auth: Authorization):
        self.app = app
        self.auth = auth

        self.app.add_url_rule("/profile", view_func=self.profilePage)

    def profilePage(self):
        return render_template("profile.html", user=self.auth.auth_user(request.cookies.get("token")))