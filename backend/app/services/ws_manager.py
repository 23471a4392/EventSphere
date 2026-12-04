"""In-memory WebSocket connection manager for real-time notifications and chat events."""

import asyncio
from collections import defaultdict
from typing import Any, Dict, Optional, Set
from fastapi import WebSocket


class ConnectionManager:
    def __init__(self) -> None:
        self._connections: Dict[int, Set[WebSocket]] = defaultdict(set)
        self._loop: Optional[asyncio.AbstractEventLoop] = None

    def set_loop(self, loop: asyncio.AbstractEventLoop) -> None:
        self._loop = loop

    async def connect(self, user_id: int, websocket: WebSocket) -> None:
        await websocket.accept()
        self._connections[user_id].add(websocket)

    def disconnect(self, user_id: int, websocket: WebSocket) -> None:
        conns = self._connections.get(user_id)
        if conns:
            conns.discard(websocket)
            if not conns:
                self._connections.pop(user_id, None)

    async def send_to_user(self, user_id: int, payload: Dict[str, Any]) -> None:
        conns = list(self._connections.get(user_id, ()))
        for ws in conns:
            try:
                await ws.send_json(payload)
            except Exception:
                self.disconnect(user_id, ws)

    def dispatch(self, user_id: int, payload: Dict[str, Any]) -> None:
        """Schedule a WebSocket push safely from sync or async FastAPI handlers."""
        if user_id not in self._connections:
            return
        try:
            running_loop = asyncio.get_running_loop()
            running_loop.create_task(self.send_to_user(user_id, payload))
            return
        except RuntimeError:
            pass

        if self._loop and self._loop.is_running():
            asyncio.run_coroutine_threadsafe(self.send_to_user(user_id, payload), self._loop)


ws_manager = ConnectionManager()
