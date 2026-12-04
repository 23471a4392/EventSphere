"""Tests for JWT-authenticated WebSocket connection and live notification/message pushes."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from starlette.websockets import WebSocketDisconnect

from app.core.database import Base, get_db
from app.main import app
from app.services.seed import seed_database


@pytest.fixture()
def client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(engine, "connect")
    def set_pragma(dbapi_connection, _):
        cur = dbapi_connection.cursor()
        cur.execute("PRAGMA foreign_keys=ON")
        cur.close()

    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    seed_database(db)
    db.close()

    def override_get_db():
        s = TestingSessionLocal()
        try:
            yield s
        finally:
            s.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as tc:
        yield tc
    app.dependency_overrides.clear()


def test_websocket_rejects_invalid_token(client: TestClient):
    with pytest.raises(WebSocketDisconnect):
        with client.websocket_connect("/api/ws?token=invalid.jwt.token") as ws:
            ws.receive_json()


def test_websocket_live_notification_and_chat_push(client: TestClient):
    c_login = client.post(
        "/api/auth/login",
        json={"email": "customer@eventsphere.com", "password": "Customer@123"},
    ).json()
    v_login = client.post(
        "/api/auth/login",
        json={"email": "atelier.lumiere@eventsphere.com", "password": "Vendor@123"},
    ).json()

    c_token = c_login["access_token"]
    v_token = v_login["access_token"]

    with client.websocket_connect(f"/api/ws?token={v_token}") as ws:
        hello = ws.receive_json()
        assert hello["event"] == "connected"
        assert hello["user_id"] == v_login["user"]["id"]

        # Customer sends a message to Atelier Lumière (vendor id 1)
        res = client.post(
            "/api/conversations",
            headers={"Authorization": f"Bearer {c_token}"},
            json={
                "vendor_id": 1,
                "subject": "Live WS Test",
                "initial_message": "Testing instant WebSocket notification!",
            },
        )
        assert res.status_code == 201
        conv_id = res.json()["id"]

        pushed = ws.receive_json()
        assert pushed["event"] == "notification"
        assert "New Client Message" in pushed["data"]["title"]

        # Follow-up message triggers notification + live chat_message event
        msg_res = client.post(
            f"/api/conversations/{conv_id}/messages",
            headers={"Authorization": f"Bearer {c_token}"},
            json={"content": "Ping over WS"},
        )
        assert msg_res.status_code == 201

        ev1 = ws.receive_json()
        ev2 = ws.receive_json()
        events = {ev1["event"], ev2["event"]}
        assert "notification" in events
        assert "chat_message" in events
