import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.models.entities import Admin, AdminSession

ITERATIONS = 600_000
SESSION_HOURS = 8


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, ITERATIONS)
    return f"pbkdf2_sha256${ITERATIONS}${salt.hex()}${digest.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        algorithm, count, salt, expected = stored.split("$")
        if algorithm != "pbkdf2_sha256" or not 300_000 <= int(count) <= 1_000_000:
            return False
        actual = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), int(count))
        return hmac.compare_digest(actual, bytes.fromhex(expected))
    except (ValueError, TypeError):
        return False


# Executa PBKDF2 mesmo para conta inexistente, evitando uma diferença trivial de tempo no login.
DUMMY_HASH = hash_password("not-a-real-password")


def sign_in(db: Session, email: str, password: str) -> tuple[Admin, str] | None:
    admin = db.scalar(select(Admin).where(Admin.email == email.strip().lower(), Admin.active.is_(True)))
    if admin is None:
        verify_password(password, DUMMY_HASH)
        return None
    if not verify_password(password, admin.password_hash):
        return None
    token = secrets.token_urlsafe(48)
    # O token bruto só volta ao cliente; o banco guarda seu hash para permitir revogação.
    db.add(AdminSession(
        admin_id=admin.id,
        token_hash=hashlib.sha256(token.encode()).hexdigest(),
        expires_at=datetime.now(timezone.utc) + timedelta(hours=SESSION_HOURS),
    ))
    db.commit()
    return admin, token


def admin_for_token(db: Session, token: str) -> Admin | None:
    if len(token) < 40 or len(token) > 160:
        return None
    digest = hashlib.sha256(token.encode()).hexdigest()
    return db.scalar(select(Admin).join(AdminSession, AdminSession.admin_id == Admin.id).where(
        AdminSession.token_hash == digest,
        AdminSession.expires_at > datetime.now(timezone.utc),
        Admin.active.is_(True),
    ))


def sign_out(db: Session, token: str) -> None:
    digest = hashlib.sha256(token.encode()).hexdigest()
    row = db.scalar(select(AdminSession).where(AdminSession.token_hash == digest))
    if row:
        db.delete(row)
        db.commit()


def reset_password(db: Session, email: str, new_password: str) -> None:
    admin = db.scalar(select(Admin).where(Admin.email == email.strip().lower(), Admin.active.is_(True)))
    if admin is None:
        return
    admin.password_hash = hash_password(new_password)
    # Uma senha nova invalida todas as sessões anteriores da conta.
    db.execute(delete(AdminSession).where(AdminSession.admin_id == admin.id))
    db.commit()
