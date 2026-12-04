import asyncio
from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI, Query, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import Base, SessionLocal, engine, get_db
from app.core.security import decode_token
from app.models.models import Booking, PlatformSetting, User, VendorCategory, VendorProfile
from app.routers import admin, auth, bookings, categories, events, interactions, quotations, vendors
from app.services.seed import seed_database
from app.services.ws_manager import ws_manager


@asynccontextmanager
async def lifespan(app: FastAPI):
    ws_manager.set_loop(asyncio.get_running_loop())
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="EventSphere API",
    description="Luxury Multi-Vendor Event Booking & Management Platform",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=str(settings.UPLOAD_DIR)), name="uploads")

app.include_router(auth.router)
app.include_router(categories.router)
app.include_router(vendors.router)
app.include_router(bookings.router)
app.include_router(quotations.router)
app.include_router(interactions.router)
app.include_router(admin.router)
app.include_router(events.router)


@app.get("/api/health")
def health_check():
    return {"status": "ok", "app": settings.APP_NAME}


@app.get("/api/public/overview")
def public_overview(db: Session = Depends(get_db)):
    banner = db.query(PlatformSetting).filter(PlatformSetting.key == "announcement_banner").first()
    return {
        "approved_vendors": db.query(VendorProfile).filter(VendorProfile.approval_status == "approved").count(),
        "verified_vendors": db.query(VendorProfile).filter(VendorProfile.approval_status == "approved", VendorProfile.is_verified == True).count(),
        "categories_count": db.query(VendorCategory).filter(VendorCategory.is_active == True).count(),
        "completed_celebrations": db.query(Booking).filter(Booking.status == "Completed").count(),
        "announcement_banner": banner.value if banner else None,
    }


@app.websocket("/api/ws")
async def websocket_endpoint(websocket: WebSocket, token: str = Query(...), db: Session = Depends(get_db)):
    try:
        payload = decode_token(token)
        user_id = int(payload.get("sub", 0))
    except Exception:
        await websocket.close(code=4001)
        return

    user = db.query(User).filter(User.id == user_id).first()
    if not user or not user.is_active or user.is_suspended:
        await websocket.close(code=4003)
        return

    await ws_manager.connect(user.id, websocket)
    try:
        await websocket.send_json({"event": "connected", "user_id": user.id})
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        ws_manager.disconnect(user.id, websocket)
    except Exception:
        ws_manager.disconnect(user.id, websocket)
