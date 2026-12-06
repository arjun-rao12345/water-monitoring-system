import os
from pathlib import Path
from pydantic_settings import BaseSettings

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
DEFAULT_DB_PATH = PROJECT_ROOT / "water_quality.db"

class Settings(BaseSettings):
    PROJECT_NAME: str = "AquaTrust Water Quality Monitoring & Assurance Platform"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api"
    
    # Database: Supports PostgreSQL or SQLite.
    # Default to absolute path for water_quality.db if DATABASE_URL is not set or PostgreSQL is unavailable.
    DATABASE_URL: str = os.getenv("DATABASE_URL", f"sqlite:///{DEFAULT_DB_PATH}")
    
    # JWT Authentication
    SECRET_KEY: str = os.getenv("SECRET_KEY", "smart_water_super_secret_jwt_key_2026_change_in_prod")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    
    # Simulation Engine configuration
    SIMULATION_INTERVAL_SECONDS: float = float(os.getenv("SIMULATION_INTERVAL_SECONDS", "3.0"))
    AUTO_SIMULATION_ENABLED: bool = True
    
    class Config:
        case_sensitive = True

settings = Settings()
