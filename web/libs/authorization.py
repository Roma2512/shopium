from datetime import timedelta
from .database import *

class Authorization:
    def __init__(self):
        self.tokens = {}

    def add_token(self, user_id):
        token_key = uuid.uuid4().hex
        self.tokens[token_key] = {
            "user_id": user_id,
            "time": datetime.now()
        }
        for token in list(self.tokens):
            last = self.tokens[token].get("time")
            if last is None or datetime.now() - last > timedelta(days=7):
                del self.tokens[token]
        return token_key

    def auth_user(self, token_key):
        token = self.tokens.get(token_key)
        if not token: return False

        last = token.get("time")
        if last is None or datetime.now() - last > timedelta(days=7):
            del self.tokens[token_key]
            return False

        user_id = token.get("user_id")
        if not user_id:
            del self.tokens[token_key]
            return False

        user = get_user(user_id)
        if not user:
            del self.tokens[token_key]
            return False

        return user

    def remove_tokens(self, user_id):
        for token in list(self.tokens):
            uid = self.tokens[token].get("user_id")
            if uid and uid == user_id:
                del self.tokens[token]