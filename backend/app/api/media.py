from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.entities import Cat, CatPhoto
from app.services.upload_service import storage_path

router = APIRouter(tags=["media"])


@router.get("/media/cats/{name}")
def public_cat_photo(name: str, db: Session = Depends(get_db)):
    try:
        path = storage_path("cats", name)
    except ValueError:
        raise HTTPException(404, "Photo not found") from None
    # A existência do arquivo não basta: ele deve pertencer a um gato publicado.
    linked = db.scalar(select(CatPhoto.id).join(Cat, Cat.id == CatPhoto.cat_id).where(
        CatPhoto.url == f"/api/v1/media/cats/{name}", Cat.published.is_(True)))
    if linked is None or not path.is_file():
        raise HTTPException(404, "Photo not found")
    return FileResponse(path, media_type="image/jpeg", headers={"Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff"})


@router.get("/admin/media/cats/{name}")
def admin_cat_photo(name: str, db: Session = Depends(get_db)):
    try:
        path = storage_path("cats", name)
    except ValueError:
        raise HTTPException(404, "Photo not found") from None
    linked = db.scalar(select(CatPhoto.id).where(CatPhoto.url == f"/api/v1/media/cats/{name}"))
    if linked is None or not path.is_file():
        raise HTTPException(404, "Photo not found")
    return FileResponse(path, media_type="image/jpeg", headers={"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"})
