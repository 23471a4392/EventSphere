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


@app.get("/api/public/stats")
def public_city_and_category_stats(db: Session = Depends(get_db)):
    """Return city distribution and category vendor counts for homepage discovery hubs."""
    approved = db.query(VendorProfile).filter(VendorProfile.approval_status == "approved").all()
    city_map = {}
    for vp in approved:
        c = (vp.city or "Other").strip() or "Other"
        entry = city_map.setdefault(
            c,
            {"city": c, "vendor_count": 0, "verified_count": 0, "price_sum": 0.0, "price_count": 0},
        )
        entry["vendor_count"] += 1
        if vp.is_verified:
            entry["verified_count"] += 1
        if vp.starting_price is not None:
            entry["price_sum"] += float(vp.starting_price)
            entry["price_count"] += 1

    cities = sorted(
        [
            {
                "city": item["city"],
                "vendor_count": item["vendor_count"],
                "verified_count": item["verified_count"],
                "avg_starting_price": round(item["price_sum"] / item["price_count"], 2)
                if item["price_count"]
                else 0.0,
            }
            for item in city_map.values()
        ],
        key=lambda x: (-x["vendor_count"], x["city"]),
    )

    cats = (
        db.query(VendorCategory)
        .filter(VendorCategory.is_active == True)
        .order_by(VendorCategory.display_order.asc())
        .all()
    )
    top_categories = []
    for cat in cats:
        cnt = sum(1 for vp in approved if any(c.id == cat.id for c in vp.categories))
        top_categories.append({"slug": cat.slug, "name": cat.name, "vendor_count": cnt})
    top_categories.sort(key=lambda x: (-x["vendor_count"], x["name"]))

    return {"cities": cities, "top_categories": top_categories[:8]}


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
