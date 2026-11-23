"""Interactive local admin creation. Never writes passwords to source files."""

from getpass import getpass

from sqlalchemy import select

from app.db.database import SessionLocal
from app.models.entities import Admin
from app.services.admin_auth_service import hash_password


def main() -> None:
    email = input("E-mail do administrador: ").strip().lower()
    name = input("Nome do administrador: ").strip()
    password = getpass("Senha (mínimo 12 caracteres): ")
    confirmation = getpass("Confirme a senha: ")
    if not email or "@" not in email or not name or len(password) < 12 or password != confirmation:
        raise SystemExit("Dados inválidos ou senhas diferentes; nenhuma alteração feita.")
    with SessionLocal.begin() as db:
        admin = db.scalar(select(Admin).where(Admin.email == email))
        if admin:
            admin.name = name
            admin.password_hash = hash_password(password)
            admin.active = True
        else:
            db.add(Admin(name=name, email=email, password_hash=hash_password(password), active=True))
    print("Administrador local configurado. A senha não foi exibida nem gravada em arquivos.")


if __name__ == "__main__":
    main()
