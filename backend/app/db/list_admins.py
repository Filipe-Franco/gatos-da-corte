"""List local admin accounts without exposing password hashes or sessions."""

from sqlalchemy import select

from app.db.database import SessionLocal
from app.models.entities import Admin


def main() -> None:
    with SessionLocal() as db:
        admins = db.scalars(select(Admin).order_by(Admin.email)).all()
        if not admins:
            print("Nenhum administrador cadastrado.")
            return
        for admin in admins:
            status = "ativo" if admin.active else "inativo"
            print(f"{admin.email} ({status})")


if __name__ == "__main__":
    main()
