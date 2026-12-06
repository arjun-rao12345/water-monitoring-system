import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import engine, Base
from app.simulation.engine import simulation_engine
from app.utils.websocket_manager import ws_manager
from seed import seed_database

# Routers
from app.routers import (
    auth,
    admin,
    sources,
    readings,
    alerts,
    simulation,
    analytics,
    reports,
    inspections,
    audit
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("aquatrust.main")

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Ensure tables exist, seed initial data & verify admin accounts
    logger.info("Initializing database and models...")
    Base.metadata.create_all(bind=engine)
    seed_database()

    logger.info("Starting background simulation engine...")
    simulation_engine.start(interval_seconds=settings.SIMULATION_INTERVAL_SECONDS)
    
    yield
    
    # Shutdown
    logger.info("Stopping simulation engine...")
    simulation_engine.stop()

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="AquaTrust: Enterprise Water Quality Monitoring, Real-Time Telemetry & Contamination Assurance Platform",
    lifespan=lifespan
)

# Standard compliant CORS configuration
# Explicit origins + regex ensures browsers never fail credentialed preflight requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ],
    allow_origin_regex=r"https?://.*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API routers
app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(admin.router, prefix=settings.API_V1_STR)
app.include_router(sources.router, prefix=settings.API_V1_STR)
app.include_router(readings.router, prefix=settings.API_V1_STR)
app.include_router(alerts.router, prefix=settings.API_V1_STR)
app.include_router(simulation.router, prefix=settings.API_V1_STR)
app.include_router(analytics.router, prefix=settings.API_V1_STR)
app.include_router(reports.router, prefix=settings.API_V1_STR)
app.include_router(inspections.router, prefix=settings.API_V1_STR)
app.include_router(audit.router, prefix=settings.API_V1_STR)

# Real-time Live Sensor Stream WebSocket endpoint
@app.websocket("/ws/live")
async def websocket_live_stream(websocket: WebSocket):
    await ws_manager.connect(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
    except Exception as e:
        logger.warning(f"WebSocket client error: {e}")
        ws_manager.disconnect(websocket)

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "app": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "simulation_running": simulation_engine.is_running,
        "simulation_interval": simulation_engine.interval_seconds,
        "connected_ws_clients": len(ws_manager.active_connections)
    }

@app.get("/")
def root():
    return {
        "message": "Welcome to AquaTrust Water Quality Monitoring & Assurance Platform API",
        "docs": "/docs",
        "health": "/api/health"
    }
