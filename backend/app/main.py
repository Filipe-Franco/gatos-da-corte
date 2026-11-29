from collections import defaultdict, deque
from threading import Lock
from time import monotonic

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.router import api_router
from app.core.config import settings
from app.db.database import SessionLocal
from app.services.admin_auth_service import admin_for_token

app = FastAPI(
    title=settings.app_name,
    version="0.4.0",
    docs_url="/docs" if settings.app_env == "development" else None,
    redoc_url=None,
    openapi_url="/openapi.json" if settings.app_env == "development" else None,
)
if settings.app_env == "development":
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[origin.strip() for origin in settings.cors_origins.split(",") if origin.strip()],
        allow_methods=["GET", "POST", "PATCH", "PUT", "DELETE"],
        allow_headers=["Authorization", "Content-Type"],
    )

# Limite simples por IP e processo para o ambiente local; produção precisa de estado compartilhado.
_attempts: dict[tuple[str, str], deque[float]] = defaultdict(deque)
_attempt_lock = Lock()


def too_many_attempts(client: str, bucket: str, max_attempts: int, window_seconds: int) -> bool:
    now = monotonic()
    with _attempt_lock:
        attempts = _attempts[(client, bucket)]
        while attempts and attempts[0] < now - window_seconds:
            attempts.popleft()
        if len(attempts) >= max_attempts:
            return True
        attempts.append(now)
        return False


@app.middleware("http")
async def basic_security(request: Request, call_next):
    path = request.url.path
    method = request.method
    if method == "OPTIONS":
        return await call_next(request)
    upload = path.endswith("/upload") or path.endswith("/with-attachments")
    # O limite HTTP é uma primeira barreira; cada arquivo também é validado ao ser lido.
    max_body = 36 * 1024 * 1024 if upload else 1024 * 1024
    try:
        content_length = int(request.headers.get("content-length", "0"))
    except ValueError:
        return JSONResponse({"detail": "Invalid Content-Length"}, status_code=400)
    if content_length > max_body:
        return JSONResponse({"detail": "Request too large"}, status_code=413)
    if content_length < 0:
        return JSONResponse({"detail": "Invalid Content-Length"}, status_code=400)
    if method in {"POST", "PUT", "PATCH"} and not request.headers.get("content-length"):
        return JSONResponse({"detail": "Content-Length required"}, status_code=411)

    client = request.client.host if request.client else "unknown"
    if path == "/api/v1/admin/session" and method == "POST":
        if too_many_attempts(client, "login", 5, 60):
            return JSONResponse({"detail": "Too many attempts"}, status_code=429)
    elif path == "/api/v1/admin/password-reset" and method == "POST":
        if too_many_attempts(client, "password-reset", 3, 900):
            return JSONResponse({"detail": "Too many attempts"}, status_code=429)
    elif path in {"/api/v1/adoption-applications", "/api/v1/medication-requests", "/api/v1/medication-requests/with-attachments"} and method == "POST":
        if too_many_attempts(client, "intake", 10, 3600):
            return JSONResponse({"detail": "Too many requests"}, status_code=429)

    public_admin_action = method == "POST" and path in {"/api/v1/admin/session", "/api/v1/admin/password-reset"}
    # Autorização comum às rotas /admin/*; os routers ainda restringem o uso a development.
    if path.startswith("/api/v1/admin/") and not public_admin_action:
        if settings.app_env != "development":
            return JSONResponse({"detail": "Not found"}, status_code=404)
        authorization = request.headers.get("authorization", "")
        if not authorization.startswith("Bearer "):
            return JSONResponse({"detail": "Authentication required"}, status_code=401)
        token = authorization.removeprefix("Bearer ")
        with SessionLocal() as db:
            admin = admin_for_token(db, token)
        if admin is None:
            return JSONResponse({"detail": "Invalid or expired session"}, status_code=401)
        request.state.admin_id = admin.id

    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    if path.startswith("/api/v1/admin/") or path.startswith("/api/v1/medication-requests") or path.startswith("/api/v1/adoption-applications"):
        response.headers["Cache-Control"] = "no-store"
    return response


app.include_router(api_router)
