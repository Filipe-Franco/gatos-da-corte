import hmac
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.database import get_db
from app.services.admin_auth_service import reset_password, sign_in, sign_out

router = APIRouter(tags=["admin-auth"])


class Credentials(BaseModel):
    model_config = ConfigDict(extra="forbid")
    email: str = Field(min_length=3, max_length=255)
    password: str = Field(min_length=1, max_length=1024)


class PasswordReset(BaseModel):
    model_config = ConfigDict(extra="forbid")
    email: str = Field(min_length=3, max_length=255)
    reset_code: str = Field(alias="resetCode", min_length=1, max_length=256)
    new_password: str = Field(alias="newPassword", min_length=12, max_length=1024)


@router.post("/admin/session")
def create_session(payload: Credentials, db: Annotated[Session, Depends(get_db)]):
    if settings.app_env != "development":
        raise HTTPException(404, "Not found")
    result = sign_in(db, payload.email, payload.password)
    if result is None:
        raise HTTPException(401, "Credenciais inválidas")
    admin, token = result
    return {"token": token, "email": admin.email, "name": admin.name}


@router.post("/admin/password-reset", status_code=204)
def reset_admin_password(payload: PasswordReset, db: Annotated[Session, Depends(get_db)]):
    if settings.app_env != "development":
        raise HTTPException(404, "Not found")
    configured = settings.admin_reset_code
    if len(configured) < 24:
        raise HTTPException(503, "Redefinição local não configurada")
    if not hmac.compare_digest(payload.reset_code.encode(), configured.encode()):
        raise HTTPException(401, "Código de recuperação inválido")
    reset_password(db, payload.email, payload.new_password)


@router.delete("/admin/session", status_code=204)
def delete_session(request: Request, db: Annotated[Session, Depends(get_db)]):
    sign_out(db, request.headers["authorization"].removeprefix("Bearer "))
