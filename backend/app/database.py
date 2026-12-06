from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from app.config import settings, DEFAULT_DB_PATH
import logging

logger = logging.getLogger("uvicorn.error")

database_url = settings.DATABASE_URL

# Normalize postgresql:// scheme if provided as postgres:// (common in some hosting environments)
if database_url.startswith("postgres://"):
    database_url = database_url.replace("postgres://", "postgresql://", 1)

connect_args = {}
if database_url.startswith("sqlite"):
    connect_args["check_same_thread"] = False

try:
    engine = create_engine(database_url, connect_args=connect_args)
    # Test connection
    with engine.connect() as conn:
        pass
except Exception as e:
    logger.warning(f"Could not connect to {database_url} ({e}). Falling back to SQLite at {DEFAULT_DB_PATH}.")
    database_url = f"sqlite:///{DEFAULT_DB_PATH}"
    engine = create_engine(database_url, connect_args={"check_same_thread": False})

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
