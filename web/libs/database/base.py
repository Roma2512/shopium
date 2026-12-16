from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from .forms import DataBase

engine = create_engine(
    "sqlite:///database.db",
    pool_size=10,
    max_overflow=20,
    pool_timeout=60,
    pool_recycle=3600,
)

DataBase.metadata.create_all(engine)

SESSION = sessionmaker(autocommit=False, autoflush=False, bind=engine)