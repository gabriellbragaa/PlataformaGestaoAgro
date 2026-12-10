import os

SECRET_KEY = os.getenv(
    "SECRET_KEY",
    "DEV-ONLY-autoagronordeste-adm-esta-chave"
)

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60